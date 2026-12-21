import { beforeEach, describe, expect, it } from "vitest";
import { ConflictError } from "@/lib/errors";
import { resetEnvCacheForTests } from "@/lib/env";
import {
  generateUniqueSlug,
  provisionClient,
  resendClientInvitation,
  revokeClientInvitation,
  type ProvisioningRepo,
} from "@/modules/admin/provisioning";
import type { EmailProvider } from "@/modules/email/service";

function createInMemoryProvisioningRepo() {
  const tenants = new Map<
    string,
    {
      id: string;
      companyName: string;
      slug: string;
      contactPerson: string;
      email: string;
      phone: string;
      status: "PENDING_INVITATION" | "ACTIVE" | "SUSPENDED" | "ARCHIVED";
      profileStatus: "NOT_STARTED" | "IN_PROGRESS" | "SUBMITTED" | "APPROVED" | "CHANGES_REQUESTED";
      createdAt: Date;
    }
  >();

  const users = new Map<string, { id: string; email: string }>();
  const invitations = new Map<
    string,
    {
      id: string;
      tenantId: string;
      userId: string;
      tokenHash: string;
      expiresAt: Date;
      consumedAt: Date | null;
      revokedAt: Date | null;
      deliveryStatus: "PENDING" | "SENT" | "FAILED";
      deliveryError: string | null;
      sentAt: Date | null;
    }
  >();
  const auditLogs: Array<{ action: string; tenantId: string }> = [];
  let seq = 1;

  const repo: ProvisioningRepo = {
    async findUserByEmail(email) {
      for (const u of users.values()) {
        if (u.email === email) return u;
      }
      return null;
    },
    async slugExists(slug) {
      for (const t of tenants.values()) {
        if (t.slug === slug) return true;
      }
      return false;
    },
    async createTenantUserAndInvitation(input) {
      const tenantId = `tenant-${seq++}`;
      const userId = `user-${seq++}`;
      const invitationId = `inv-${seq++}`;

      const tenant = {
        id: tenantId,
        companyName: input.companyName,
        slug: input.slug,
        contactPerson: input.contactPerson,
        email: input.email,
        phone: input.phone,
        status: "PENDING_INVITATION" as const,
        profileStatus: "NOT_STARTED" as const,
        createdAt: new Date(),
      };
      tenants.set(tenantId, tenant);
      users.set(userId, { id: userId, email: input.email });
      invitations.set(invitationId, {
        id: invitationId,
        tenantId,
        userId,
        tokenHash: input.tokenHash,
        expiresAt: input.expiresAt,
        consumedAt: null,
        revokedAt: null,
        deliveryStatus: "PENDING",
        deliveryError: null,
        sentAt: null,
      });
      auditLogs.push({ action: "CLIENT_PROVISIONED", tenantId });

      return { tenant, userId, invitationId };
    },
    async updateInvitationDelivery(input) {
      const inv = invitations.get(input.invitationId);
      if (inv) {
        inv.deliveryStatus = input.deliveryStatus;
        inv.deliveryError = input.deliveryError;
        inv.sentAt = input.sentAt;
      }
    },
    async findTenantWithPrimaryInvite(tenantId) {
      const tenant = tenants.get(tenantId);
      if (!tenant) return null;
      const user = [...users.values()].find((u) => u.email === tenant.email) ?? null;
      return {
        id: tenant.id,
        companyName: tenant.companyName,
        slug: tenant.slug,
        contactPerson: tenant.contactPerson,
        email: tenant.email,
        status: tenant.status,
        primaryUserId: user?.id ?? null,
      };
    },
    async revokeAndCreateInvitation(input) {
      for (const inv of invitations.values()) {
        if (inv.tenantId === input.tenantId && !inv.consumedAt && !inv.revokedAt) {
          inv.revokedAt = new Date();
        }
      }
      const invitationId = `inv-${seq++}`;
      invitations.set(invitationId, {
        id: invitationId,
        tenantId: input.tenantId,
        userId: input.userId,
        tokenHash: input.tokenHash,
        expiresAt: input.expiresAt,
        consumedAt: null,
        revokedAt: null,
        deliveryStatus: "PENDING",
        deliveryError: null,
        sentAt: null,
      });
      auditLogs.push({ action: "INVITATION_RESENT", tenantId: input.tenantId });
      return { invitationId };
    },
    async revokeActiveInvitations(input) {
      let count = 0;
      for (const inv of invitations.values()) {
        if (inv.tenantId === input.tenantId && !inv.consumedAt && !inv.revokedAt) {
          inv.revokedAt = new Date();
          count++;
        }
      }
      auditLogs.push({ action: "INVITATION_REVOKED", tenantId: input.tenantId });
      return count;
    },
  };

  return { repo, tenants, users, invitations, auditLogs };
}

describe("client provisioning", () => {
  beforeEach(() => {
    process.env.DATABASE_URL = "mysql://user:pass@localhost:4000/nexora";
    process.env.AUTH_SECRET = "0123456789abcdef0123456789abcdef";
    process.env.APP_BASE_DOMAIN = "portal.genzneuralx.com";
    process.env.APP_BASE_URL = "https://portal.genzneuralx.com";
    resetEnvCacheForTests();
  });

  it("provisions a client transactionally, hashes token, and sends email", async () => {
    const { repo, invitations, auditLogs } = createInMemoryProvisioningRepo();
    let capturedUrl = "";
    const emailProvider: EmailProvider = {
      async sendInvitationEmail(input) {
        capturedUrl = input.invitationUrl;
        return { delivered: true, providerMessageId: "msg_123" };
      },
    };

    const result = await provisionClient(
      {
        companyName: "Acme Robotics",
        contactPerson: "Jane Doe",
        email: "Jane@Acme.com",
        phone: "+1 555 010 2030",
      },
      { actorUserId: "admin-1", requestId: "req-1", repo, emailProvider },
    );

    expect(result.tenant.slug).toBe("acme-robotics");
    expect(result.tenant.status).toBe("PENDING_INVITATION");
    expect(result.invitation.deliveryStatus).toBe("SENT");
    expect(capturedUrl).toMatch(/^https:\/\/acme-robotics\.portal\.genzneuralx\.com\/accept-invitation\?token=/);

    const storedInvite = invitations.get(result.invitation.id)!;
    const rawToken = new URL(capturedUrl).searchParams.get("token")!;
    expect(storedInvite.tokenHash).not.toBe(rawToken);
    expect(auditLogs).toContainEqual({ action: "CLIENT_PROVISIONED", tenantId: result.tenant.id });
  });

  it("handles slug collisions and avoids reserved slugs", async () => {
    const { repo } = createInMemoryProvisioningRepo();
    const okEmail: EmailProvider = {
      async sendInvitationEmail() {
        return { delivered: true };
      },
    };

    const first = await provisionClient(
      {
        companyName: "Acme Corp",
        contactPerson: "Alice",
        email: "a@acme.com",
        phone: "123456",
      },
      { actorUserId: "admin-1", requestId: "req-1", repo, emailProvider: okEmail },
    );
    const second = await provisionClient(
      {
        companyName: "Acme Corp",
        contactPerson: "Bob",
        email: "b@acme.com",
        phone: "123456",
      },
      { actorUserId: "admin-1", requestId: "req-2", repo, emailProvider: okEmail },
    );

    expect(first.tenant.slug).toBe("acme-corp");
    expect(second.tenant.slug).toBe("acme-corp-2");

    const reservedSlug = await generateUniqueSlug("admin", repo);
    expect(reservedSlug).toBe("client-ws");
  });

  it("rejects duplicate email addresses with ConflictError", async () => {
    const { repo } = createInMemoryProvisioningRepo();
    const okEmail: EmailProvider = {
      async sendInvitationEmail() {
        return { delivered: true };
      },
    };

    await provisionClient(
      {
        companyName: "Alpha",
        contactPerson: "Alice",
        email: "alice@alpha.com",
        phone: "123456",
      },
      { actorUserId: "admin-1", requestId: "req-1", repo, emailProvider: okEmail },
    );

    await expect(
      provisionClient(
        {
          companyName: "Alpha Two",
          contactPerson: "Alice",
          email: "ALICE@alpha.com",
          phone: "123456",
        },
        { actorUserId: "admin-1", requestId: "req-2", repo, emailProvider: okEmail },
      ),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("marks invitation FAILED when email delivery fails and supports resend/revoke", async () => {
    const { repo, invitations } = createInMemoryProvisioningRepo();
    const failingEmail: EmailProvider = {
      async sendInvitationEmail() {
        return { delivered: false, errorMessage: "SMTP timeout" };
      },
    };
    const workingEmail: EmailProvider = {
      async sendInvitationEmail() {
        return { delivered: true, providerMessageId: "msg_retry" };
      },
    };

    const created = await provisionClient(
      {
        companyName: "Beta Co",
        contactPerson: "Bob",
        email: "bob@beta.com",
        phone: "123456",
      },
      { actorUserId: "admin-1", requestId: "req-1", repo, emailProvider: failingEmail },
    );

    expect(created.invitation.deliveryStatus).toBe("FAILED");
    expect(created.invitation.deliveryError).toBe("SMTP timeout");

    const resent = await resendClientInvitation(created.tenant.id, {
      actorUserId: "admin-1",
      requestId: "req-2",
      repo,
      emailProvider: workingEmail,
    });

    expect(resent.deliveryStatus).toBe("SENT");
    expect(invitations.get(created.invitation.id)?.revokedAt).not.toBeNull();
    expect(invitations.get(resent.invitationId)?.revokedAt).toBeNull();

    const revoked = await revokeClientInvitation(created.tenant.id, {
      actorUserId: "admin-1",
      requestId: "req-3",
      repo,
    });
    expect(revoked.revokedCount).toBe(1);
    expect(invitations.get(resent.invitationId)?.revokedAt).not.toBeNull();
  });
});
