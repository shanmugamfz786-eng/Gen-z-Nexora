import { z } from "zod";
import { getDb } from "@/lib/db";
import { BadRequestError, ConflictError, NotFoundError } from "@/lib/errors";
import { hashPassword, hashToken } from "@/modules/auth/crypto";

export const acceptInvitationSchema = z.object({
  token: z.string().trim().min(16, "Invalid invitation token").max(256),
  password: z
    .string()
    .min(10, "Password must be at least 10 characters")
    .max(128, "Password is too long")
    .regex(/[A-Z]/, "Password must include at least one uppercase letter")
    .regex(/[a-z]/, "Password must include at least one lowercase letter")
    .regex(/[0-9]/, "Password must include at least one number"),
});

export interface InvitationDetails {
  id: string;
  tenantId: string;
  userId: string;
  expiresAt: Date;
  consumedAt: Date | null;
  revokedAt: Date | null;
  email: string;
  contactPerson: string;
  companyName: string;
}

export interface InvitationRepo {
  findByTokenHashAndTenant(tokenHash: string, tenantId: string): Promise<InvitationDetails | null>;
  consumeAndActivate(input: {
    invitationId: string;
    tenantId: string;
    userId: string;
    passwordHash: string;
    requestId: string;
  }): Promise<boolean>;
}

export const prismaInvitationRepo: InvitationRepo = {
  async findByTokenHashAndTenant(tokenHash, tenantId) {
    const db = getDb();
    const record = await db.invitation.findFirst({
      where: {
        tokenHash,
        tenantId,
      },
      select: {
        id: true,
        tenantId: true,
        userId: true,
        expiresAt: true,
        consumedAt: true,
        revokedAt: true,
        user: { select: { email: true } },
        tenant: { select: { companyName: true, contactPerson: true } },
      },
    });

    if (!record) return null;

    return {
      id: record.id,
      tenantId: record.tenantId,
      userId: record.userId,
      expiresAt: record.expiresAt,
      consumedAt: record.consumedAt,
      revokedAt: record.revokedAt,
      email: record.user.email,
      contactPerson: record.tenant.contactPerson,
      companyName: record.tenant.companyName,
    };
  },

  async consumeAndActivate(input) {
    const db = getDb();
    return db.$transaction(async (tx) => {
      const now = new Date();
      const updated = await tx.invitation.updateMany({
        where: {
          id: input.invitationId,
          tenantId: input.tenantId,
          consumedAt: null,
          revokedAt: null,
          expiresAt: { gt: now },
        },
        data: { consumedAt: now },
      });

      if (updated.count !== 1) {
        return false;
      }

      await tx.user.update({
        where: { id: input.userId },
        data: {
          passwordHash: input.passwordHash,
          status: "ACTIVE",
        },
      });

      await tx.tenant.update({
        where: { id: input.tenantId },
        data: { status: "ACTIVE" },
      });

      await tx.auditLog.create({
        data: {
          tenantId: input.tenantId,
          actorUserId: input.userId,
          action: "INVITATION_ACCEPTED",
          targetType: "Invitation",
          targetId: input.invitationId,
          requestId: input.requestId,
        },
      });

      return true;
    });
  },
};

function assertValidInvitationState(invitation: InvitationDetails | null): asserts invitation is InvitationDetails {
  if (!invitation) {
    throw new NotFoundError("Invitation link is invalid", "INVITATION_INVALID");
  }
  if (invitation.revokedAt) {
    throw new ConflictError("This invitation has been revoked", "INVITATION_REVOKED");
  }
  if (invitation.consumedAt) {
    throw new ConflictError("This invitation has already been used", "INVITATION_CONSUMED");
  }
  if (invitation.expiresAt.getTime() <= Date.now()) {
    throw new BadRequestError("This invitation has expired", "INVITATION_EXPIRED");
  }
}

export async function verifyInvitation(
  rawToken: string,
  tenantId: string,
  repo: InvitationRepo = prismaInvitationRepo,
): Promise<{
  email: string;
  companyName: string;
  contactPerson: string;
  expiresAt: Date;
}> {
  if (!rawToken || rawToken.length < 16) {
    throw new NotFoundError("Invitation link is invalid", "INVITATION_INVALID");
  }

  const tokenHash = hashToken(rawToken);
  const invitation = await repo.findByTokenHashAndTenant(tokenHash, tenantId);
  assertValidInvitationState(invitation);

  return {
    email: invitation.email,
    companyName: invitation.companyName,
    contactPerson: invitation.contactPerson,
    expiresAt: invitation.expiresAt,
  };
}

export async function acceptInvitation(
  rawInput: { token: string; password: string },
  context: {
    tenantId: string;
    requestId: string;
    repo?: InvitationRepo;
  },
): Promise<{ userId: string; tenantId: string; email: string }> {
  const input = acceptInvitationSchema.parse(rawInput);
  const repo = context.repo ?? prismaInvitationRepo;
  const tokenHash = hashToken(input.token);

  const invitation = await repo.findByTokenHashAndTenant(tokenHash, context.tenantId);
  assertValidInvitationState(invitation);

  const passwordHash = await hashPassword(input.password);
  const consumed = await repo.consumeAndActivate({
    invitationId: invitation.id,
    tenantId: context.tenantId,
    userId: invitation.userId,
    passwordHash,
    requestId: context.requestId,
  });

  if (!consumed) {
    throw new ConflictError("Invitation is no longer valid", "INVITATION_CONFLICT");
  }

  return {
    userId: invitation.userId,
    tenantId: invitation.tenantId,
    email: invitation.email,
  };
}
