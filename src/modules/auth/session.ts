import type { GlobalRole, MemberStatus, TenantMemberRole, UserStatus } from "@prisma/client";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import { ForbiddenError, NotFoundError, UnauthorizedError } from "@/lib/errors";
import { generateOpaqueToken, hashToken } from "@/modules/auth/crypto";
import type { ResolvedTenant } from "@/modules/tenants/resolver";

export const SESSION_COOKIE_NAME = "nexora_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  globalRole: GlobalRole;
  status: UserStatus;
  mfaEnabled: boolean;
}

export interface ActiveSession {
  id: string;
  userId: string;
  mfaVerified: boolean;
  expiresAt: Date;
  user: SessionUser;
}

export interface TenantMembership {
  id: string;
  tenantId: string;
  userId: string;
  role: TenantMemberRole;
  isPrimary: boolean;
  status: MemberStatus;
}

export interface AuthRepo {
  createSession(input: {
    userId: string;
    tokenHash: string;
    mfaVerified: boolean;
    expiresAt: Date;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<{ id: string }>;
  findSessionByTokenHash(tokenHash: string): Promise<(ActiveSession & { revokedAt: Date | null }) | null>;
  revokeSessionById(sessionId: string): Promise<void>;
  revokeAllUserSessions(userId: string): Promise<void>;
  findMembership(tenantId: string, userId: string): Promise<TenantMembership | null>;
}

export const prismaAuthRepo: AuthRepo = {
  async createSession(input) {
    const db = getDb();
    return db.session.create({
      data: input,
      select: { id: true },
    });
  },
  async findSessionByTokenHash(tokenHash) {
    const db = getDb();
    return db.session.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        userId: true,
        mfaVerified: true,
        expiresAt: true,
        revokedAt: true,
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            globalRole: true,
            status: true,
            mfaEnabled: true,
          },
        },
      },
    });
  },
  async revokeSessionById(sessionId) {
    const db = getDb();
    await db.session.update({
      where: { id: sessionId },
      data: { revokedAt: new Date() },
    });
  },
  async revokeAllUserSessions(userId) {
    const db = getDb();
    await db.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  },
  async findMembership(tenantId, userId) {
    const db = getDb();
    return db.tenantMember.findUnique({
      where: {
        tenantId_userId: { tenantId, userId },
      },
      select: {
        id: true,
        tenantId: true,
        userId: true,
        role: true,
        isPrimary: true,
        status: true,
      },
    });
  },
};

export async function issueSession(
  userId: string,
  options: { mfaVerified: boolean; ipAddress?: string; userAgent?: string; repo?: AuthRepo },
): Promise<{ rawToken: string; sessionId: string; expiresAt: Date }> {
  const repo = options.repo ?? prismaAuthRepo;
  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  const created = await repo.createSession({
    userId,
    tokenHash,
    mfaVerified: options.mfaVerified,
    expiresAt,
    ipAddress: options.ipAddress,
    userAgent: options.userAgent,
  });

  return { rawToken, sessionId: created.id, expiresAt };
}

export async function rotateSession(
  oldSessionId: string,
  userId: string,
  options: { mfaVerified: boolean; ipAddress?: string; userAgent?: string; repo?: AuthRepo },
): Promise<{ rawToken: string; sessionId: string; expiresAt: Date }> {
  const repo = options.repo ?? prismaAuthRepo;
  await repo.revokeSessionById(oldSessionId);
  return issueSession(userId, options);
}

export async function authenticateRawToken(
  rawToken: string | undefined | null,
  repo: AuthRepo = prismaAuthRepo,
): Promise<ActiveSession> {
  if (!rawToken) {
    throw new UnauthorizedError("Authentication required");
  }

  const tokenHash = hashToken(rawToken);
  const session = await repo.findSessionByTokenHash(tokenHash);

  if (!session || session.revokedAt || session.expiresAt.getTime() <= Date.now()) {
    throw new UnauthorizedError("Session is invalid or expired");
  }

  if (session.user.status !== "ACTIVE") {
    throw new ForbiddenError("Account is not active", "ACCOUNT_INACTIVE");
  }

  if (session.user.globalRole === "MASTER_ADMIN" && (!session.user.mfaEnabled || !session.mfaVerified)) {
    throw new ForbiddenError("MFA verification is required for Master Admin", "MFA_REQUIRED");
  }

  return {
    id: session.id,
    userId: session.userId,
    mfaVerified: session.mfaVerified,
    expiresAt: session.expiresAt,
    user: session.user,
  };
}

export async function getSessionFromCookies(): Promise<ActiveSession | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  try {
    return await authenticateRawToken(rawToken);
  } catch {
    return null;
  }
}

export function buildSessionCookieOptions(expiresAt: Date, isProduction: boolean) {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isProduction,
    path: "/",
    expires: expiresAt,
  };
}

export interface TenantAuthorizationContext {
  session: ActiveSession;
  tenant: ResolvedTenant;
  membership: TenantMembership | null;
  accessType: "MASTER_ADMIN" | TenantMemberRole;
}

/**
 * Verifies that the authenticated user is authorized for the server-resolved tenant.
 * Deliberately returns 404 when a non-admin user tries to access a tenant they do not belong to,
 * preventing cross-tenant enumeration.
 */
export async function authorizeTenantAccess(
  session: ActiveSession,
  tenant: ResolvedTenant,
  repo: AuthRepo = prismaAuthRepo,
): Promise<TenantAuthorizationContext> {
  if (session.user.globalRole === "MASTER_ADMIN") {
    return {
      session,
      tenant,
      membership: null,
      accessType: "MASTER_ADMIN",
    };
  }

  const membership = await repo.findMembership(tenant.id, session.user.id);
  if (!membership || membership.status !== "ACTIVE") {
    throw new NotFoundError("Workspace not found", "WORKSPACE_NOT_FOUND");
  }

  return {
    session,
    tenant,
    membership,
    accessType: membership.role,
  };
}
