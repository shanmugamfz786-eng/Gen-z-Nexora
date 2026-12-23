import { z } from "zod";
import { getDb } from "@/lib/db";
import { ConflictError } from "@/lib/errors";
import { generateOpaqueToken, hashPassword, hashToken } from "@/modules/auth/crypto";
import {
  buildPasswordResetUrl,
  resendEmailProvider,
  type EmailProvider,
} from "@/modules/email/service";

const RESET_TOKEN_TTL_MS = 1000 * 60 * 30; // 30 minutes

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Valid email address is required").max(255),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(16, "Invalid reset token").max(256),
  password: z
    .string()
    .min(10, "Password must be at least 10 characters")
    .max(128, "Password is too long")
    .regex(/[A-Z]/, "Password must include at least one uppercase letter")
    .regex(/[a-z]/, "Password must include at least one lowercase letter")
    .regex(/[0-9]/, "Password must include at least one number"),
});

export interface PasswordResetRepo {
  findActiveUserForReset(
    email: string,
    tenantId: string | null,
  ): Promise<{ id: string; name: string; email: string } | null>;
  createResetToken(input: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
    tenantId: string | null;
    requestId: string;
  }): Promise<{ id: string }>;
  consumeTokenAndResetPassword(input: {
    tokenHash: string;
    passwordHash: string;
    now: Date;
    requestId: string;
  }): Promise<boolean>;
}

export const prismaPasswordResetRepo: PasswordResetRepo = {
  async findActiveUserForReset(email, tenantId) {
    const db = getDb();
    const user = await db.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
        globalRole: true,
      },
    });
    if (!user || user.status !== "ACTIVE") return null;

    if (tenantId && user.globalRole !== "MASTER_ADMIN") {
      const membership = await db.tenantMember.findUnique({
        where: { tenantId_userId: { tenantId, userId: user.id } },
        select: { status: true },
      });
      if (!membership || membership.status !== "ACTIVE") {
        return null;
      }
    }

    return { id: user.id, name: user.name, email: user.email };
  },

  async createResetToken(input) {
    const db = getDb();
    return db.$transaction(async (tx) => {
      await tx.passwordResetToken.updateMany({
        where: { userId: input.userId, consumedAt: null },
        data: { consumedAt: new Date() },
      });

      const created = await tx.passwordResetToken.create({
        data: {
          userId: input.userId,
          tokenHash: input.tokenHash,
          expiresAt: input.expiresAt,
        },
        select: { id: true },
      });

      await tx.auditLog.create({
        data: {
          tenantId: input.tenantId,
          actorUserId: input.userId,
          action: "PASSWORD_RESET_REQUESTED",
          targetType: "PasswordResetToken",
          targetId: created.id,
          requestId: input.requestId,
        },
      });

      return created;
    });
  },

  async consumeTokenAndResetPassword(input) {
    const db = getDb();
    return db.$transaction(async (tx) => {
      const token = await tx.passwordResetToken.findUnique({
        where: { tokenHash: input.tokenHash },
        select: { id: true, userId: true },
      });
      if (!token) return false;

      const consumed = await tx.passwordResetToken.updateMany({
        where: {
          id: token.id,
          consumedAt: null,
          expiresAt: { gt: input.now },
        },
        data: { consumedAt: input.now },
      });
      if (consumed.count !== 1) return false;

      await tx.user.update({
        where: { id: token.userId },
        data: { passwordHash: input.passwordHash },
      });

      // Invalidate all active sessions on password reset
      await tx.session.updateMany({
        where: { userId: token.userId, revokedAt: null },
        data: { revokedAt: input.now },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: token.userId,
          action: "PASSWORD_RESET_COMPLETED",
          targetType: "User",
          targetId: token.userId,
          requestId: input.requestId,
        },
      });

      return true;
    });
  },
};

export async function requestPasswordReset(
  rawInput: unknown,
  context: {
    tenantId: string | null;
    tenantSlug: string | null;
    requestId: string;
    repo?: PasswordResetRepo;
    emailProvider?: EmailProvider;
  },
): Promise<{ ok: true; message: string }> {
  const input = forgotPasswordSchema.parse(rawInput);
  const email = input.email.toLowerCase();
  const repo = context.repo ?? prismaPasswordResetRepo;
  const emailProvider = context.emailProvider ?? resendEmailProvider;

  const user = await repo.findActiveUserForReset(email, context.tenantId);

  if (user) {
    const rawToken = generateOpaqueToken(32);
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);

    await repo.createResetToken({
      userId: user.id,
      tokenHash,
      expiresAt,
      tenantId: context.tenantId,
      requestId: context.requestId,
    });

    const resetUrl = buildPasswordResetUrl(rawToken, context.tenantSlug);
    await emailProvider.sendPasswordResetEmail?.({
      to: user.email,
      name: user.name,
      resetUrl,
      expiresAt,
    });
  }

  // Generic response prevents account enumeration
  return {
    ok: true,
    message: "If an account exists for that email, a password reset link has been sent.",
  };
}

export async function resetPasswordWithToken(
  rawInput: unknown,
  context: {
    requestId: string;
    repo?: PasswordResetRepo;
  },
): Promise<{ ok: true }> {
  const input = resetPasswordSchema.parse(rawInput);
  const repo = context.repo ?? prismaPasswordResetRepo;
  const tokenHash = hashToken(input.token);
  const passwordHash = await hashPassword(input.password);

  const ok = await repo.consumeTokenAndResetPassword({
    tokenHash,
    passwordHash,
    now: new Date(),
    requestId: context.requestId,
  });

  if (!ok) {
    throw new ConflictError("Password reset link is invalid or expired", "RESET_TOKEN_INVALID");
  }

  return { ok: true };
}
