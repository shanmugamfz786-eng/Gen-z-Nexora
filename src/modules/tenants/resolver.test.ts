import { describe, expect, it } from "vitest";
import { ForbiddenError, NotFoundError } from "@/lib/errors";
import { resolveHostContext, type ResolvedTenant, type TenantLookupRepo } from "@/modules/tenants/resolver";

function createMockRepo(tenants: ResolvedTenant[]): TenantLookupRepo {
  return {
    async findBySlug(slug: string) {
      return tenants.find((t) => t.slug === slug) ?? null;
    },
  };
}

describe("resolveHostContext", () => {
  const baseDomain = "portal.genzneuralx.com";
  const repo = createMockRepo([
    { id: "t-acme", slug: "acme", companyName: "Acme Corp", status: "ACTIVE" },
    { id: "t-susp", slug: "suspendedco", companyName: "Suspended Co", status: "SUSPENDED" },
    { id: "t-arch", slug: "archivedco", companyName: "Archived Co", status: "ARCHIVED" },
    { id: "t-pend", slug: "pendingco", companyName: "Pending Co", status: "PENDING_INVITATION" },
  ]);

  it("resolves admin portal host", async () => {
    const ctx = await resolveHostContext("portal.genzneuralx.com", baseDomain, { repo });
    expect(ctx).toEqual({ kind: "admin_portal" });
  });

  it("resolves active tenant from subdomain", async () => {
    const ctx = await resolveHostContext("acme.portal.genzneuralx.com", baseDomain, { repo });
    expect(ctx).toEqual({
      kind: "tenant",
      tenant: { id: "t-acme", slug: "acme", companyName: "Acme Corp", status: "ACTIVE" },
    });
  });

  it("rejects unknown and reserved slugs with NotFoundError", async () => {
    await expect(
      resolveHostContext("unknown.portal.genzneuralx.com", baseDomain, { repo }),
    ).rejects.toBeInstanceOf(NotFoundError);

    await expect(
      resolveHostContext("admin.portal.genzneuralx.com", baseDomain, { repo }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("blocks suspended and archived tenants", async () => {
    await expect(
      resolveHostContext("suspendedco.portal.genzneuralx.com", baseDomain, { repo }),
    ).rejects.toBeInstanceOf(ForbiddenError);

    await expect(
      resolveHostContext("archivedco.portal.genzneuralx.com", baseDomain, { repo }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("blocks pending invitation tenant unless explicitly allowed", async () => {
    await expect(
      resolveHostContext("pendingco.portal.genzneuralx.com", baseDomain, { repo }),
    ).rejects.toBeInstanceOf(ForbiddenError);

    const ctx = await resolveHostContext("pendingco.portal.genzneuralx.com", baseDomain, {
      repo,
      allowPendingInvitation: true,
    });
    expect(ctx.kind).toBe("tenant");
  });
});
