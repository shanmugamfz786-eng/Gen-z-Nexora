import crypto from "node:crypto";
import type { InvitationDeliveryStatus, ProfileStatus, TenantStatus } from "@prisma/client";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { generateOpaqueToken, hashToken } from "@/modules/auth/crypto";
import {
  buildInvitationUrl,
  resendEmailProvider,
  type EmailProvider,
} from "@/modules/email/service";
import { generateBaseSlug, isReservedSlug } from "@/modules/tenants/slug";

const INVITATION_TTL_MS = 1000 * 60 * 60 * 48; // 48 hours

export const createClientSchema = z.object({
  companyName: z.string().trim().min(2, "Company name is required").max(255),
  contactPerson: z.string().trim().min(2, "Contact person is required").max(255),
  email: z.string().trim().email("Valid email address is required").max(255),
  phone: z.string().trim().min(6, "Phone number is required").max(50),
});

export type CreateClientInput = z.infer<typeof createClientSchema>;

export interface ProvisionedClientResult {
  tenant: {
    id: string;
    companyName: string;
    slug: string;
    contactPerson: string;
    email: string;
    phone: string;
    status: TenantStatus;
    profileStatus: ProfileStatus;
    createdAt: Date;
  };
  invitation: {
    id: string;
    expiresAt: Date;
    deliveryStatus: InvitationDeliveryStatus;
    deliveryError: string | null;
  };
}

export interface ProvisioningRepo {
  findUserByEmail(email: string): Promise<{ id: string } | null>;
  slugExists(slug: string): Promise<boolean>;
  createTenantUserAndInvitation(input: {
    companyName: string;
    slug: string;
    contactPerson: string;
    email: string;
    phone: string;
    tokenHash: string;
    expiresAt: Date;
    actorUserId: string;
    requestId: string;
  }): Promise<{
    tenant: ProvisionedClientResult["tenant"];
    userId: string;
    invitationId: string;
  }>;
  updateInvitationDelivery(input: {
    invitationId: string;
    deliveryStatus: InvitationDeliveryStatus;
    deliveryError: string | null;
    sentAt: Date | null;
  }): Promise<void>;
  findTenantWithPrimaryInvite(tenantId: string): Promise<{
    id: string;
    companyName: string;
    slug: string;
    contactPerson: string;
    email: string;
    status: TenantStatus;
    primaryUserId: string | null;
  } | null>;
  revokeAndCreateInvitation(input: {
    tenantId: string;
    userId: string;
    tokenHash: string;
    expiresAt: Date;
    actorUserId: string;
    requestId: string;
  }): Promise<{ invitationId: string }>;
  revokeActiveInvitations(input: {
    tenantId: string;
    actorUserId: string;
    requestId: string;
  }): Promise<number>;
}

export const prismaProvisioningRepo: ProvisioningRepo = {
  async findUserByEmail(email) {
    const db = getDb();
    return db.user.findUnique({ where: { email }, select: { id: true } });
  },
  async slugExists(slug) {
    const db = getDb();
    const existing = await db.tenant.findUnique({ where: { slug }, select: { id: true } });
    return Boolean(existing);
  },
  async createTenantUserAndInvitation(input) {
    const db = getDb();
    return db.$transaction(async (tx) => {
      const tenant = await tx.tenant.create({
        data: {
          companyName: input.companyName,
          slug: input.slug,
          contactPerson: input.contactPerson,
          email: input.email,
          phone: input.phone,
          status: "PENDING_INVITATION",
          profileStatus: "NOT_STARTED",
        },
        select: {
          id: true,
          companyName: true,
          slug: true,
          contactPerson: true,
          email: true,
          phone: true,
          status: true,
          profileStatus: true,
          createdAt: true,
        },
      });

      const user = await tx.user.create({
        data: {
          name: input.contactPerson,
          email: input.email,
          passwordHash: null,
          globalRole: "NONE",
          status: "INVITED",
        },
        select: { id: true },
      });

      await tx.tenantMember.create({
        data: {
          tenantId: tenant.id,
          userId: user.id,
          role: "CLIENT_PRIMARY",
          isPrimary: true,
          status: "ACTIVE",
        },
      });

      const invitation = await tx.invitation.create({
        data: {
          tenantId: tenant.id,
          userId: user.id,
          tokenHash: input.tokenHash,
          expiresAt: input.expiresAt,
          deliveryStatus: "PENDING",
          createdByUserId: input.actorUserId,
        },
        select: { id: true },
      });

      await tx.auditLog.create({
        data: {
          tenantId: tenant.id,
          actorUserId: input.actorUserId,
          action: "CLIENT_PROVISIONED",
          targetType: "Tenant",
          targetId: tenant.id,
          requestId: input.requestId,
          metadataJson: {
            slug: tenant.slug,
            email: tenant.email,
            invitationId: invitation.id,
          },
        },
      });

      return { tenant, userId: user.id, invitationId: invitation.id };
    });
  },
  async updateInvitationDelivery(input) {
    const db = getDb();
    await db.invitation.update({
      where: { id: input.invitationId },
      data: {
        deliveryStatus: input.deliveryStatus,
        deliveryError: input.deliveryError,
        sentAt: input.sentAt,
      },
    });
  },
  async findTenantWithPrimaryInvite(tenantId) {
    const db = getDb();
    const tenant = await db.tenant.findUnique({
      where: { id: tenantId },
      select: {
        id: true,
        companyName: true,
        slug: true,
        contactPerson: true,
        email: true,
        status: true,
        members: {
          where: { role: "CLIENT_PRIMARY", isPrimary: true },
          select: { userId: true },
          take: 1,
        },
      },
    });
    if (!tenant) return null;
    return {
      id: tenant.id,
      companyName: tenant.companyName,
      slug: tenant.slug,
      contactPerson: tenant.contactPerson,
      email: tenant.email,
      status: tenant.status,
      primaryUserId: tenant.members[0]?.userId ?? null,
    };
  },
  async revokeAndCreateInvitation(input) {
    const db = getDb();
    return db.$transaction(async (tx) => {
      await tx.invitation.updateMany({
        where: {
          tenantId: input.tenantId,
          consumedAt: null,
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      });

      const created = await tx.invitation.create({
        data: {
          tenantId: input.tenantId,
          userId: input.userId,
          tokenHash: input.tokenHash,
          expiresAt: input.expiresAt,
          deliveryStatus: "PENDING",
          createdByUserId: input.actorUserId,
        },
        select: { id: true },
      });

      await tx.auditLog.create({
        data: {
          tenantId: input.tenantId,
          actorUserId: input.actorUserId,
          action: "INVITATION_RESENT",
          targetType: "Invitation",
          targetId: created.id,
          requestId: input.requestId,
        },
      });

      return { invitationId: created.id };
    });
  },
  async revokeActiveInvitations(input) {
    const db = getDb();
    return db.$transaction(async (tx) => {
      const result = await tx.invitation.updateMany({
        where: {
          tenantId: input.tenantId,
          consumedAt: null,
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      });

      await tx.auditLog.create({
        data: {
          tenantId: input.tenantId,
          actorUserId: input.actorUserId,
          action: "INVITATION_REVOKED",
          targetType: "Tenant",
          targetId: input.tenantId,
          requestId: input.requestId,
          metadataJson: { revokedCount: result.count },
        },
      });

      return result.count;
    });
  },
};

export async function generateUniqueSlug(
  companyName: string,
  repo: Pick<ProvisioningRepo, "slugExists">,
): Promise<string> {
  const base = generateBaseSlug(companyName);
  if (!isReservedSlug(base) && !(await repo.slugExists(base))) {
    return base;
  }

  for (let i = 2; i <= 10; i++) {
    const candidate = `${base}-${i}`;
    if (!isReservedSlug(candidate) && !(await repo.slugExists(candidate))) {
      return candidate;
    }
  }

  const suffix = crypto.randomBytes(2).toString("hex");
  return `${base}-${suffix}`;
}

export async function provisionClient(
  rawInput: CreateClientInput,
  context: {
    actorUserId: string;
    requestId: string;
    repo?: ProvisioningRepo;
    emailProvider?: EmailProvider;
  },
): Promise<ProvisionedClientResult> {
  const input = createClientSchema.parse(rawInput);
  const email = input.email.toLowerCase();
  const repo = context.repo ?? prismaProvisioningRepo;
  const emailProvider = context.emailProvider ?? resendEmailProvider;

  const existingUser = await repo.findUserByEmail(email);
  if (existingUser) {
    throw new ConflictError("A user with this email address already exists", "DUPLICATE_EMAIL");
  }

  const slug = await generateUniqueSlug(input.companyName, repo);
  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + INVITATION_TTL_MS);

  const created = await repo.createTenantUserAndInvitation({
    companyName: input.companyName,
    slug,
    contactPerson: input.contactPerson,
    email,
    phone: input.phone,
    tokenHash,
    expiresAt,
    actorUserId: context.actorUserId,
    requestId: context.requestId,
  });

  const invitationUrl = buildInvitationUrl(slug, rawToken);
  const delivery = await emailProvider.sendInvitationEmail({
    to: email,
    contactPerson: input.contactPerson,
    companyName: input.companyName,
    invitationUrl,
    expiresAt,
  });

  const deliveryStatus: InvitationDeliveryStatus = delivery.delivered ? "SENT" : "FAILED";
  const deliveryError = delivery.delivered ? null : (delivery.errorMessage ?? "Delivery failed");

  await repo.updateInvitationDelivery({
    invitationId: created.invitationId,
    deliveryStatus,
    deliveryError,
    sentAt: delivery.delivered ? new Date() : null,
  });

  return {
    tenant: created.tenant,
    invitation: {
      id: created.invitationId,
      expiresAt,
      deliveryStatus,
      deliveryError,
    },
  };
}

export async function resendClientInvitation(
  tenantId: string,
  context: {
    actorUserId: string;
    requestId: string;
    repo?: ProvisioningRepo;
    emailProvider?: EmailProvider;
  },
): Promise<{
  invitationId: string;
  expiresAt: Date;
  deliveryStatus: InvitationDeliveryStatus;
  deliveryError: string | null;
}> {
  const repo = context.repo ?? prismaProvisioningRepo;
  const emailProvider = context.emailProvider ?? resendEmailProvider;

  const tenant = await repo.findTenantWithPrimaryInvite(tenantId);
  if (!tenant || !tenant.primaryUserId) {
    throw new NotFoundError("Client tenant not found", "TENANT_NOT_FOUND");
  }

  if (tenant.status !== "PENDING_INVITATION") {
    throw new ConflictError("Client has already activated or is not pending invitation", "INVALID_TENANT_STATE");
  }

  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + INVITATION_TTL_MS);

  const { invitationId } = await repo.revokeAndCreateInvitation({
    tenantId: tenant.id,
    userId: tenant.primaryUserId,
    tokenHash,
    expiresAt,
    actorUserId: context.actorUserId,
    requestId: context.requestId,
  });

  const invitationUrl = buildInvitationUrl(tenant.slug, rawToken);
  const delivery = await emailProvider.sendInvitationEmail({
    to: tenant.email,
    contactPerson: tenant.contactPerson,
    companyName: tenant.companyName,
    invitationUrl,
    expiresAt,
  });

  const deliveryStatus: InvitationDeliveryStatus = delivery.delivered ? "SENT" : "FAILED";
  const deliveryError = delivery.delivered ? null : (delivery.errorMessage ?? "Delivery failed");

  await repo.updateInvitationDelivery({
    invitationId,
    deliveryStatus,
    deliveryError,
    sentAt: delivery.delivered ? new Date() : null,
  });

  return {
    invitationId,
    expiresAt,
    deliveryStatus,
    deliveryError,
  };
}

export async function revokeClientInvitation(
  tenantId: string,
  context: {
    actorUserId: string;
    requestId: string;
    repo?: ProvisioningRepo;
  },
): Promise<{ revokedCount: number }> {
  const repo = context.repo ?? prismaProvisioningRepo;
  const tenant = await repo.findTenantWithPrimaryInvite(tenantId);
  if (!tenant) {
    throw new NotFoundError("Client tenant not found", "TENANT_NOT_FOUND");
  }

  const revokedCount = await repo.revokeActiveInvitations({
    tenantId: tenant.id,
    actorUserId: context.actorUserId,
    requestId: context.requestId,
  });

  return { revokedCount };
}
