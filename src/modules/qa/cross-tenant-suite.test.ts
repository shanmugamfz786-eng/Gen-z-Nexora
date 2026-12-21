import { describe, expect, it } from "vitest";
import { buildTenantCacheKey } from "@/lib/cache";
import { BadRequestError, NotFoundError } from "@/lib/errors";
import { authorizeTenantAccess, type ActiveSession } from "@/modules/auth/session";
import { buildProjectChannelName } from "@/modules/chat/realtime";
import { resolveHostContext, type ResolvedTenant, type TenantLookupRepo } from "@/modules/tenants/resolver";

describe("Phase 9 QA: cross-tenant isolation, host spoofing & cache scoping", () => {
  const baseDomain = "portal.genzneuralx.com";
  const tenantA: ResolvedTenant = {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    slug: "acme",
    companyName: "Acme Corp",
    status: "ACTIVE",
  };
  const tenantB: ResolvedTenant = {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    slug: "northstar",
    companyName: "Northstar Labs",
    status: "ACTIVE",
  };

  const tenantRepo: TenantLookupRepo = {
    async findBySlug(slug) {
      if (slug === "acme") return tenantA;
      if (slug === "northstar") return tenantB;
      return null;
    },
  };

  it("prevents host-header spoofing and reserved/unknown subdomain access", async () => {
    await expect(resolveHostContext("evil.com", baseDomain, { repo: tenantRepo })).rejects.toBeInstanceOf(
      NotFoundError,
    );
    await expect(
      resolveHostContext("acme.portal.genzneuralx.com.evil.com", baseDomain, { repo: tenantRepo }),
    ).rejects.toBeInstanceOf(NotFoundError);
    await expect(
      resolveHostContext("admin.portal.genzneuralx.com", baseDomain, { repo: tenantRepo }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("enforces strict tenant boundary between Client A and Tenant B", async () => {
    const clientASession: ActiveSession = {
      id: "sess-a",
      userId: "user-a",
      mfaVerified: false,
      expiresAt: new Date(Date.now() + 60_000),
      user: {
        id: "user-a",
        email: "alice@acme.com",
        name: "Alice",
        globalRole: "NONE",
        status: "ACTIVE",
        mfaEnabled: false,
      },
    };

    const mockAuthRepo = {
      async createSession() {
        return { id: "s" };
      },
      async findSessionByTokenHash() {
        return null;
      },
      async revokeSessionById() {},
      async revokeAllUserSessions() {},
      async findMembership(tenantId: string, userId: string) {
        if (tenantId === tenantA.id && userId === "user-a") {
          return {
            id: "mem-a",
            tenantId: tenantA.id,
            userId: "user-a",
            role: "CLIENT_PRIMARY" as const,
            isPrimary: true,
            status: "ACTIVE" as const,
          };
        }
        return null;
      },
    };

    const ctxA = await authorizeTenantAccess(clientASession, tenantA, mockAuthRepo);
    expect(ctxA.tenant.id).toBe(tenantA.id);

    await expect(authorizeTenantAccess(clientASession, tenantB, mockAuthRepo)).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it("scopes cache keys and realtime channels by tenantId", () => {
    const keyA = buildTenantCacheKey(tenantA.id, "projects", "list");
    const keyB = buildTenantCacheKey(tenantB.id, "projects", "list");
    expect(keyA).not.toBe(keyB);
    expect(keyA).toContain(tenantA.id);

    expect(() => buildTenantCacheKey("", "projects", "list")).toThrow(BadRequestError);

    const chanA = buildProjectChannelName(tenantA.id, "proj-1");
    const chanB = buildProjectChannelName(tenantB.id, "proj-1");
    expect(chanA).not.toBe(chanB);
    expect(chanA).toBe(`private:tenant:${tenantA.id}:project:proj-1`);
  });
});
