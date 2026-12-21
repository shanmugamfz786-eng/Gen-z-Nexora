import { describe, expect, it } from "vitest";
import { BadRequestError, ConflictError, NotFoundError } from "@/lib/errors";
import { generateOpaqueToken, hashToken } from "@/modules/auth/crypto";
import {
  acceptInvitation,
  verifyInvitation,
  type InvitationDetails,
  type InvitationRepo,
} from "@/modules/invitations/service";

function createInMemoryInvitationRepo(seed: InvitationDetails[]) {
  const store = new Map<string, InvitationDetails & { tokenHash: string }>();
  for (const item of seed) {
    store.set(item.id, { ...item, tokenHash: "" });
  }

  const tokenMap = new Map<string, string>(); // tokenHash -> id
  const activatedUsers = new Set<string>();
  const activatedTenants = new Set<string>();

  const repo: InvitationRepo = {
    async findByTokenHashAndTenant(tokenHash, tenantId) {
      const id = tokenMap.get(tokenHash);
      if (!id) return null;
      const item = store.get(id);
      if (!item || item.tenantId !== tenantId) return null;
      return item;
    },
    async consumeAndActivate(input) {
      const item = store.get(input.invitationId);
      if (
        !item ||
        item.tenantId !== input.tenantId ||
        item.consumedAt ||
        item.revokedAt ||
        item.expiresAt.getTime() <= Date.now()
      ) {
        return false;
      }
      item.consumedAt = new Date();
      activatedUsers.add(input.userId);
      activatedTenants.add(input.tenantId);
      return true;
    },
  };

  return {
    repo,
    registerToken(id: string, rawToken: string) {
      const hash = hashToken(rawToken);
      tokenMap.set(hash, id);
      const item = store.get(id);
      if (item) item.tokenHash = hash;
    },
    activatedUsers,
    activatedTenants,
  };
}

describe("invitation verification & acceptance", () => {
  it("verifies and atomically consumes a valid invitation once", async () => {
    const rawToken = generateOpaqueToken(32);
    const { repo, registerToken, activatedUsers, activatedTenants } = createInMemoryInvitationRepo([
      {
        id: "inv-1",
        tenantId: "tenant-a",
        userId: "user-a",
        expiresAt: new Date(Date.now() + 3600_000),
        consumedAt: null,
        revokedAt: null,
        email: "alice@acme.com",
        contactPerson: "Alice",
        companyName: "Acme Corp",
      },
    ]);
    registerToken("inv-1", rawToken);

    const verified = await verifyInvitation(rawToken, "tenant-a", repo);
    expect(verified.email).toBe("alice@acme.com");

    const accepted = await acceptInvitation(
      { token: rawToken, password: "StrongPassword123" },
      { tenantId: "tenant-a", requestId: "req-1", repo },
    );
    expect(accepted.userId).toBe("user-a");
    expect(activatedUsers.has("user-a")).toBe(true);
    expect(activatedTenants.has("tenant-a")).toBe(true);

    // Reusing the same token must fail
    await expect(
      acceptInvitation(
        { token: rawToken, password: "StrongPassword123" },
        { tenantId: "tenant-a", requestId: "req-2", repo },
      ),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("rejects expired tokens", async () => {
    const rawToken = generateOpaqueToken(32);
    const { repo, registerToken } = createInMemoryInvitationRepo([
      {
        id: "inv-exp",
        tenantId: "tenant-a",
        userId: "user-a",
        expiresAt: new Date(Date.now() - 1000),
        consumedAt: null,
        revokedAt: null,
        email: "alice@acme.com",
        contactPerson: "Alice",
        companyName: "Acme Corp",
      },
    ]);
    registerToken("inv-exp", rawToken);

    await expect(verifyInvitation(rawToken, "tenant-a", repo)).rejects.toBeInstanceOf(
      BadRequestError,
    );
  });

  it("rejects revoked tokens", async () => {
    const rawToken = generateOpaqueToken(32);
    const { repo, registerToken } = createInMemoryInvitationRepo([
      {
        id: "inv-rev",
        tenantId: "tenant-a",
        userId: "user-a",
        expiresAt: new Date(Date.now() + 3600_000),
        consumedAt: null,
        revokedAt: new Date(),
        email: "alice@acme.com",
        contactPerson: "Alice",
        companyName: "Acme Corp",
      },
    ]);
    registerToken("inv-rev", rawToken);

    await expect(verifyInvitation(rawToken, "tenant-a", repo)).rejects.toBeInstanceOf(
      ConflictError,
    );
  });

  it("rejects a valid Tenant A token when used on Tenant B subdomain", async () => {
    const rawToken = generateOpaqueToken(32);
    const { repo, registerToken } = createInMemoryInvitationRepo([
      {
        id: "inv-a",
        tenantId: "tenant-a",
        userId: "user-a",
        expiresAt: new Date(Date.now() + 3600_000),
        consumedAt: null,
        revokedAt: null,
        email: "alice@acme.com",
        contactPerson: "Alice",
        companyName: "Acme Corp",
      },
    ]);
    registerToken("inv-a", rawToken);

    await expect(verifyInvitation(rawToken, "tenant-b", repo)).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });
});
