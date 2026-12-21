import type { ProfileStatus } from "@prisma/client";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ConflictError, NotFoundError } from "@/lib/errors";

const optionalTrimmedString = (max: number) =>
  z.string().trim().max(max).optional().nullable().or(z.literal(""));

export const profileDraftSchema = z.object({
  registeredName: optionalTrimmedString(255),
  address: optionalTrimmedString(2000),
  website: optionalTrimmedString(255),
  industry: optionalTrimmedString(120),
  gstNumber: optionalTrimmedString(64),
  designation: optionalTrimmedString(120),
  alternateEmail: z.string().trim().email().max(255).optional().nullable().or(z.literal("")),
  alternatePhone: optionalTrimmedString(50),
  serviceRequired: optionalTrimmedString(255),
  requirements: optionalTrimmedString(5000),
  expectedBudget: z.coerce.number().nonnegative().max(100_000_000).optional().nullable(),
  expectedCompletionDate: z.string().trim().optional().nullable().or(z.literal("")),
});

export const profileSubmitSchema = z.object({
  registeredName: z.string().trim().min(2, "Registered company name is required").max(255),
  address: z.string().trim().min(5, "Company address is required").max(2000),
  website: optionalTrimmedString(255),
  industry: z.string().trim().min(2, "Business/industry is required").max(120),
  gstNumber: optionalTrimmedString(64),
  designation: z.string().trim().min(2, "Your designation is required").max(120),
  alternateEmail: z.string().trim().email().max(255).optional().nullable().or(z.literal("")),
  alternatePhone: optionalTrimmedString(50),
  serviceRequired: z.string().trim().min(2, "Service required is required").max(255),
  requirements: z.string().trim().min(10, "Project requirements are required").max(5000),
  expectedBudget: z.coerce.number().nonnegative().max(100_000_000).optional().nullable(),
  expectedCompletionDate: z.string().trim().optional().nullable().or(z.literal("")),
});

export const profileReviewSchema = z.object({
  decision: z.enum(["APPROVED", "CHANGES_REQUESTED"]),
  reviewNotes: z.string().trim().max(2000).optional().nullable(),
});

export interface ClientProfileRecord {
  tenantId: string;
  profileStatus: ProfileStatus;
  registeredName: string | null;
  address: string | null;
  website: string | null;
  industry: string | null;
  gstNumber: string | null;
  designation: string | null;
  alternateEmail: string | null;
  alternatePhone: string | null;
  serviceRequired: string | null;
  requirements: string | null;
  expectedBudget: number | null;
  expectedCompletionDate: string | null;
  reviewNotes: string | null;
  submittedAt: Date | null;
  reviewedAt: Date | null;
}

export interface ProfileRepo {
  getByTenantId(tenantId: string): Promise<ClientProfileRecord | null>;
  upsertDraft(input: {
    tenantId: string;
    actorUserId: string;
    requestId: string;
    data: z.infer<typeof profileDraftSchema>;
    nextStatus: ProfileStatus;
    submittedAt?: Date;
    auditAction: string;
  }): Promise<ClientProfileRecord>;
  reviewProfile(input: {
    tenantId: string;
    adminUserId: string;
    decision: "APPROVED" | "CHANGES_REQUESTED";
    reviewNotes: string | null;
    requestId: string;
  }): Promise<ClientProfileRecord>;
}

function emptyToNull(val: string | null | undefined): string | null {
  if (val === undefined || val === null) return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function parseDateOrNull(val: string | null | undefined): Date | null {
  const cleaned = emptyToNull(val);
  if (!cleaned) return null;
  const d = new Date(cleaned);
  return Number.isNaN(d.getTime()) ? null : d;
}

export const prismaProfileRepo: ProfileRepo = {
  async getByTenantId(tenantId) {
    const db = getDb();
    const tenant = await db.tenant.findUnique({
      where: { id: tenantId },
      select: {
        id: true,
        profileStatus: true,
        clientProfile: true,
      },
    });
    if (!tenant) return null;

    const p = tenant.clientProfile;
    return {
      tenantId: tenant.id,
      profileStatus: tenant.profileStatus,
      registeredName: p?.registeredName ?? null,
      address: p?.address ?? null,
      website: p?.website ?? null,
      industry: p?.industry ?? null,
      gstNumber: p?.gstNumber ?? null,
      designation: p?.designation ?? null,
      alternateEmail: p?.alternateEmail ?? null,
      alternatePhone: p?.alternatePhone ?? null,
      serviceRequired: p?.serviceRequired ?? null,
      requirements: p?.requirements ?? null,
      expectedBudget: p?.expectedBudget ? Number(p.expectedBudget) : null,
      expectedCompletionDate: p?.expectedCompletionDate
        ? p.expectedCompletionDate.toISOString().slice(0, 10)
        : null,
      reviewNotes: p?.reviewNotes ?? null,
      submittedAt: p?.submittedAt ?? null,
      reviewedAt: p?.reviewedAt ?? null,
    };
  },

  async upsertDraft(input) {
    const db = getDb();
    const { data } = input;
    return db.$transaction(async (tx) => {
      const payload = {
        registeredName: emptyToNull(data.registeredName),
        address: emptyToNull(data.address),
        website: emptyToNull(data.website),
        industry: emptyToNull(data.industry),
        gstNumber: emptyToNull(data.gstNumber),
        designation: emptyToNull(data.designation),
        alternateEmail: emptyToNull(data.alternateEmail),
        alternatePhone: emptyToNull(data.alternatePhone),
        serviceRequired: emptyToNull(data.serviceRequired),
        requirements: emptyToNull(data.requirements),
        expectedBudget: data.expectedBudget ?? null,
        expectedCompletionDate: parseDateOrNull(data.expectedCompletionDate),
        ...(input.submittedAt ? { submittedAt: input.submittedAt } : {}),
      };

      const p = await tx.clientProfile.upsert({
        where: { tenantId: input.tenantId },
        create: { tenantId: input.tenantId, ...payload },
        update: payload,
      });

      const tenant = await tx.tenant.update({
        where: { id: input.tenantId },
        data: { profileStatus: input.nextStatus },
        select: { profileStatus: true },
      });

      await tx.auditLog.create({
        data: {
          tenantId: input.tenantId,
          actorUserId: input.actorUserId,
          action: input.auditAction,
          targetType: "ClientProfile",
          targetId: p.id,
          requestId: input.requestId,
        },
      });

      return {
        tenantId: input.tenantId,
        profileStatus: tenant.profileStatus,
        registeredName: p.registeredName,
        address: p.address,
        website: p.website,
        industry: p.industry,
        gstNumber: p.gstNumber,
        designation: p.designation,
        alternateEmail: p.alternateEmail,
        alternatePhone: p.alternatePhone,
        serviceRequired: p.serviceRequired,
        requirements: p.requirements,
        expectedBudget: p.expectedBudget ? Number(p.expectedBudget) : null,
        expectedCompletionDate: p.expectedCompletionDate
          ? p.expectedCompletionDate.toISOString().slice(0, 10)
          : null,
        reviewNotes: p.reviewNotes,
        submittedAt: p.submittedAt,
        reviewedAt: p.reviewedAt,
      };
    });
  },

  async reviewProfile(input) {
    const db = getDb();
    return db.$transaction(async (tx) => {
      const now = new Date();
      const p = await tx.clientProfile.upsert({
        where: { tenantId: input.tenantId },
        create: {
          tenantId: input.tenantId,
          reviewNotes: input.reviewNotes,
          reviewedAt: now,
          reviewedByUserId: input.adminUserId,
        },
        update: {
          reviewNotes: input.reviewNotes,
          reviewedAt: now,
          reviewedByUserId: input.adminUserId,
        },
      });

      const tenant = await tx.tenant.update({
        where: { id: input.tenantId },
        data: { profileStatus: input.decision },
        select: { profileStatus: true },
      });

      await tx.auditLog.create({
        data: {
          tenantId: input.tenantId,
          actorUserId: input.adminUserId,
          action: "PROFILE_REVIEWED",
          targetType: "ClientProfile",
          targetId: p.id,
          requestId: input.requestId,
          metadataJson: { decision: input.decision },
        },
      });

      return {
        tenantId: input.tenantId,
        profileStatus: tenant.profileStatus,
        registeredName: p.registeredName,
        address: p.address,
        website: p.website,
        industry: p.industry,
        gstNumber: p.gstNumber,
        designation: p.designation,
        alternateEmail: p.alternateEmail,
        alternatePhone: p.alternatePhone,
        serviceRequired: p.serviceRequired,
        requirements: p.requirements,
        expectedBudget: p.expectedBudget ? Number(p.expectedBudget) : null,
        expectedCompletionDate: p.expectedCompletionDate
          ? p.expectedCompletionDate.toISOString().slice(0, 10)
          : null,
        reviewNotes: p.reviewNotes,
        submittedAt: p.submittedAt,
        reviewedAt: p.reviewedAt,
      };
    });
  },
};

export async function getTenantProfile(
  tenantId: string,
  repo: ProfileRepo = prismaProfileRepo,
): Promise<ClientProfileRecord> {
  const profile = await repo.getByTenantId(tenantId);
  if (!profile) {
    throw new NotFoundError("Workspace not found", "WORKSPACE_NOT_FOUND");
  }
  return profile;
}

export async function saveProfileDraft(
  tenantId: string,
  actorUserId: string,
  rawInput: unknown,
  requestId: string,
  repo: ProfileRepo = prismaProfileRepo,
): Promise<ClientProfileRecord> {
  const data = profileDraftSchema.parse(rawInput);
  const current = await getTenantProfile(tenantId, repo);

  if (current.profileStatus === "APPROVED") {
    throw new ConflictError("Approved profile cannot be overwritten as a draft", "PROFILE_APPROVED");
  }

  const nextStatus: ProfileStatus =
    current.profileStatus === "CHANGES_REQUESTED" ? "CHANGES_REQUESTED" : "IN_PROGRESS";

  return repo.upsertDraft({
    tenantId,
    actorUserId,
    requestId,
    data,
    nextStatus,
    auditAction: "PROFILE_DRAFT_SAVED",
  });
}

export async function submitTenantProfile(
  tenantId: string,
  actorUserId: string,
  rawInput: unknown,
  requestId: string,
  repo: ProfileRepo = prismaProfileRepo,
): Promise<ClientProfileRecord> {
  const data = profileSubmitSchema.parse(rawInput);
  const current = await getTenantProfile(tenantId, repo);

  if (current.profileStatus === "APPROVED") {
    throw new ConflictError("Profile is already approved", "PROFILE_APPROVED");
  }

  return repo.upsertDraft({
    tenantId,
    actorUserId,
    requestId,
    data,
    nextStatus: "SUBMITTED",
    submittedAt: new Date(),
    auditAction: "PROFILE_SUBMITTED",
  });
}

export async function reviewTenantProfile(
  tenantId: string,
  adminUserId: string,
  rawInput: unknown,
  requestId: string,
  repo: ProfileRepo = prismaProfileRepo,
): Promise<ClientProfileRecord> {
  const input = profileReviewSchema.parse(rawInput);
  await getTenantProfile(tenantId, repo);

  return repo.reviewProfile({
    tenantId,
    adminUserId,
    decision: input.decision,
    reviewNotes: emptyToNull(input.reviewNotes),
    requestId,
  });
}
