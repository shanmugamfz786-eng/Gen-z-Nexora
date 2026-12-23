import { describe, expect, it } from "vitest";
import { ForbiddenError, NotFoundError, UnauthorizedError } from "@/lib/errors";
import {
  decryptSecret,
  encryptSecret,
  hashPassword,
  hashToken,
  verifyPassword,
} from "@/modules/auth/crypto";
import {
  authenticateRawToken,
  authorizeTenantAccess,
  issueSession,
  rotateSession,
  type AuthRepo,
  type TenantMembership,
} from "@/modules/auth/session";
import type { ResolvedTenant } from "@/modules/tenants/resolver";

function createInMemoryAuthRepo() {
  const sessions = new Map<
    string,
    {
      id: string;
      userId: string;
      tokenHash: string;
      mfaVerified: boolean;
      expiresAt: Date;
      revokedAt: Date | null;
      user: {
        id: string;
        email: string;
        name: string;
        globalRole: "MASTER_ADMIN" | "EMPLOYEE" | "NONE";
        status: "INVITED" | "ACTIVE" | "DISABLED";
        mfaEnabled: boolean;
      };
    }
  >();

  const users = new Map<
    string,
    {
      id: string;
      email: string;
      name: string;
      globalRole: "MASTER_ADMIN" | "EMPLOYEE" | "NONE";
      status: "INVITED" | "ACTIVE" | "DISABLED";
      mfaEnabled: boolean;
    }
  >();

  const memberships: TenantMembership[] = [];
  let seq = 1;

  const repo: AuthRepo = {
    async createSession(input) {
      const id = `sess-${seq++}`;
      const user = users.get(input.userId)!;
      sessions.set(input.tokenHash, {
        id,
        userId: input.userId,
        tokenHash: input.tokenHash,
        mfaVerified: input.mfaVerified,
        expiresAt: input.expiresAt,
        revokedAt: null,
        user,
      });
      return { id };
    },
    async findSessionByTokenHash(tokenHash) {
      return sessions.get(tokenHash) ?? null;
    },
    async revokeSessionById(sessionId) {
      for (const sess of sessions.values()) {
        if (sess.id === sessionId) {
          sess.revokedAt = new Date();
        }
      }
    },
    async revokeAllUserSessions(userId) {
      for (const sess of sessions.values()) {
        if (sess.userId === userId && !sess.revokedAt) {
          sess.revokedAt = new Date();
        }
      }
    },
    async findMembership(tenantId, userId) {
      return memberships.find((m) => m.tenantId === tenantId && m.userId === userId) ?? null;
    },
  };

  return { repo, users, memberships, sessions };
}

describe("crypto helpers", () => {
  it("hashes and verifies passwords", async () => {
    const hash = await hashPassword("Sup3rS3cur3!Pass");
    expect(hash).not.toBe("Sup3rS3cur3!Pass");
    expect(await verifyPassword("Sup3rS3cur3!Pass", hash)).toBe(true);
    expect(await verifyPassword("wrong-password", hash)).toBe(false);
  }, 10_000);

  it("encrypts and decrypts MFA secrets symmetrically", () => {
    const secret = "JBSWY3DPEHPK3PXP";
    const authSecret = "a-32-byte-or-longer-secret-key-for-tests";
    const encrypted = encryptSecret(secret, authSecret);
    expect(encrypted).not.toContain(secret);
    expect(decryptSecret(encrypted, authSecret)).toBe(secret);
  });
});

describe("session auth & cross-tenant isolation", () => {
  const tenantA: ResolvedTenant = {
    id: "tenant-a",
    slug: "acme",
    companyName: "Acme Corp",
    status: "ACTIVE",
  };
  const tenantB: ResolvedTenant = {
    id: "tenant-b",
    slug: "northstar",
    companyName: "Northstar Labs",
    status: "ACTIVE",
  };

  it("blocks a client of Tenant A from accessing Tenant B", async () => {
    const { repo, users, memberships } = createInMemoryAuthRepo();
    users.set("user-a", {
      id: "user-a",
      email: "client@acme.com",
      name: "Alice Acme",
      globalRole: "NONE",
      status: "ACTIVE",
      mfaEnabled: false,
    });
    memberships.push({
      id: "mem-a",
      tenantId: tenantA.id,
      userId: "user-a",
      role: "CLIENT_PRIMARY",
      isPrimary: true,
      status: "ACTIVE",
    });

    const issued = await issueSession("user-a", { mfaVerified: false, repo });
    const session = await authenticateRawToken(issued.rawToken, repo);

    // Allowed on Tenant A
    const ctxA = await authorizeTenantAccess(session, tenantA, repo);
    expect(ctxA.tenant.id).toBe("tenant-a");
    expect(ctxA.accessType).toBe("CLIENT_PRIMARY");

    // Denied (404 concealment) on Tenant B
    await expect(authorizeTenantAccess(session, tenantB, repo)).rejects.toBeInstanceOf(NotFoundError);
  });

  it("blocks suspended tenant members", async () => {
    const { repo, users, memberships } = createInMemoryAuthRepo();
    users.set("user-s", {
      id: "user-s",
      email: "suspended@acme.com",
      name: "Suspended User",
      globalRole: "NONE",
      status: "ACTIVE",
      mfaEnabled: false,
    });
    memberships.push({
      id: "mem-s",
      tenantId: tenantA.id,
      userId: "user-s",
      role: "CLIENT_PRIMARY",
      isPrimary: true,
      status: "SUSPENDED",
    });

    const issued = await issueSession("user-s", { mfaVerified: false, repo });
    const session = await authenticateRawToken(issued.rawToken, repo);
    await expect(authorizeTenantAccess(session, tenantA, repo)).rejects.toBeInstanceOf(NotFoundError);
  });

  it("enforces MFA for Master Admin and allows global tenant access when verified", async () => {
    const { repo, users } = createInMemoryAuthRepo();
    users.set("admin-1", {
      id: "admin-1",
      email: "admin@genzneuralx.com",
      name: "Master Admin",
      globalRole: "MASTER_ADMIN",
      status: "ACTIVE",
      mfaEnabled: true,
    });

    const unverified = await issueSession("admin-1", { mfaVerified: false, repo });
    await expect(authenticateRawToken(unverified.rawToken, repo)).rejects.toBeInstanceOf(
      ForbiddenError,
    );

    const verified = await issueSession("admin-1", { mfaVerified: true, repo });
    const session = await authenticateRawToken(verified.rawToken, repo);
    const ctxB = await authorizeTenantAccess(session, tenantB, repo);
    expect(ctxB.accessType).toBe("MASTER_ADMIN");
  });

  it("rotates sessions and invalidates the previous token", async () => {
    const { repo, users } = createInMemoryAuthRepo();
    users.set("user-r", {
      id: "user-r",
      email: "rot@acme.com",
      name: "Rot User",
      globalRole: "NONE",
      status: "ACTIVE",
      mfaEnabled: false,
    });

    const first = await issueSession("user-r", { mfaVerified: false, repo });
    expect(hashToken(first.rawToken)).not.toBe(first.rawToken);

    const rotated = await rotateSession(first.sessionId, "user-r", { mfaVerified: false, repo });
    await expect(authenticateRawToken(first.rawToken, repo)).rejects.toBeInstanceOf(
      UnauthorizedError,
    );

    const active = await authenticateRawToken(rotated.rawToken, repo);
    expect(active.userId).toBe("user-r");
  });
});
