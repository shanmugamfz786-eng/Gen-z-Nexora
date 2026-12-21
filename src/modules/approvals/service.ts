import type { ApprovalStatus, ChangeRequestStatus } from "@prisma/client";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ConflictError, ForbiddenError, NotFoundError } from "@/lib/errors";

export const submitApprovalSchema = z.object({
  projectId: z.string().uuid(),
  milestoneId: z.string().uuid().optional().nullable(),
  title: z.string().trim().min(2).max(255),
  comment: z.string().trim().max(2000).optional().nullable(),
});

export const decideApprovalSchema = z.object({
  decision: z.enum(["APPROVED", "CHANGES_REQUESTED"]),
  comment: z.string().trim().max(2000).optional().nullable(),
});

export const createChangeRequestSchema = z.object({
  projectId: z.string().uuid(),
  title: z.string().trim().min(2).max(255),
  description: z.string().trim().min(10).max(5000),
});

export const quoteChangeRequestSchema = z.object({
  estimatedCost: z.number().nonnegative().max(100_000_000),
  estimatedDays: z.number().int().positive().max(3650),
});

export interface ApprovalRecord {
  id: string;
  tenantId: string;
  projectId: string;
  milestoneId: string | null;
  title: string;
  submittedByUserId: string;
  decisionByUserId: string | null;
  status: ApprovalStatus;
  comment: string | null;
  submittedAt: Date;
  decidedAt: Date | null;
}

export interface ChangeRequestRecord {
  id: string;
  tenantId: string;
  projectId: string;
  requestedByUserId: string;
  title: string;
  description: string;
  estimatedCost: number | null;
  estimatedDays: number | null;
  status: ChangeRequestStatus;
  createdAt: Date;
}

export interface ApprovalRepo {
  projectBelongsToTenant(projectId: string, tenantId: string): Promise<boolean>;
  createApproval(input: {
    tenantId: string;
    projectId: string;
    milestoneId: string | null;
    title: string;
    comment: string | null;
    submittedByUserId: string;
    requestId: string;
  }): Promise<ApprovalRecord>;
  findApprovalById(approvalId: string): Promise<ApprovalRecord | null>;
  listApprovalsByTenant(tenantId: string): Promise<ApprovalRecord[]>;
  recordApprovalDecision(input: {
    tenantId: string;
    approvalId: string;
    decisionByUserId: string;
    status: "APPROVED" | "CHANGES_REQUESTED";
    comment: string | null;
    requestId: string;
  }): Promise<ApprovalRecord>;
  createChangeRequest(input: {
    tenantId: string;
    projectId: string;
    requestedByUserId: string;
    title: string;
    description: string;
    requestId: string;
  }): Promise<ChangeRequestRecord>;
  listChangeRequestsByTenant(tenantId: string): Promise<ChangeRequestRecord[]>;
}

export const prismaApprovalRepo: ApprovalRepo = {
  async projectBelongsToTenant(projectId, tenantId) {
    const db = getDb();
    const p = await db.project.findFirst({ where: { id: projectId, tenantId }, select: { id: true } });
    return Boolean(p);
  },

  async createApproval(input) {
    const db = getDb();
    return db.$transaction(async (tx) => {
      const approval = await tx.approval.create({
        data: {
          tenantId: input.tenantId,
          projectId: input.projectId,
          milestoneId: input.milestoneId,
          title: input.title,
          comment: input.comment,
          submittedByUserId: input.submittedByUserId,
          status: "PENDING",
        },
      });
      await tx.auditLog.create({
        data: {
          tenantId: input.tenantId,
          actorUserId: input.submittedByUserId,
          action: "APPROVAL_SUBMITTED",
          targetType: "Approval",
          targetId: approval.id,
          requestId: input.requestId,
        },
      });
      return approval;
    });
  },

  async findApprovalById(approvalId) {
    const db = getDb();
    return db.approval.findUnique({ where: { id: approvalId } });
  },

  async listApprovalsByTenant(tenantId) {
    const db = getDb();
    return db.approval.findMany({
      where: { tenantId },
      orderBy: { submittedAt: "desc" },
    });
  },

  async recordApprovalDecision(input) {
    const db = getDb();
    return db.$transaction(async (tx) => {
      const updated = await tx.approval.update({
        where: { id: input.approvalId },
        data: {
          status: input.status,
          decisionByUserId: input.decisionByUserId,
          comment: input.comment,
          decidedAt: new Date(),
        },
      });
      await tx.auditLog.create({
        data: {
          tenantId: input.tenantId,
          actorUserId: input.decisionByUserId,
          action: "APPROVAL_DECIDED",
          targetType: "Approval",
          targetId: updated.id,
          requestId: input.requestId,
          metadataJson: { decision: input.status },
        },
      });
      return updated;
    });
  },

  async createChangeRequest(input) {
    const db = getDb();
    return db.$transaction(async (tx) => {
      const cr = await tx.changeRequest.create({
        data: {
          tenantId: input.tenantId,
          projectId: input.projectId,
          requestedByUserId: input.requestedByUserId,
          title: input.title,
          description: input.description,
          status: "SUBMITTED",
        },
      });
      await tx.auditLog.create({
        data: {
          tenantId: input.tenantId,
          actorUserId: input.requestedByUserId,
          action: "CHANGE_REQUEST_CREATED",
          targetType: "ChangeRequest",
          targetId: cr.id,
          requestId: input.requestId,
        },
      });
      return {
        ...cr,
        estimatedCost: cr.estimatedCost ? Number(cr.estimatedCost) : null,
      };
    });
  },

  async listChangeRequestsByTenant(tenantId) {
    const db = getDb();
    const rows = await db.changeRequest.findMany({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
    });
    return rows.map((r) => ({
      ...r,
      estimatedCost: r.estimatedCost ? Number(r.estimatedCost) : null,
    }));
  },
};

export async function submitDeliverableForApproval(
  actor: { userId: string; tenantId: string; globalRole: "MASTER_ADMIN" | "EMPLOYEE" | "NONE" },
  rawInput: unknown,
  requestId: string,
  repo: ApprovalRepo = prismaApprovalRepo,
): Promise<ApprovalRecord> {
  if (actor.globalRole === "NONE") {
    throw new ForbiddenError("Clients cannot submit deliverables for approval", "FORBIDDEN");
  }
  const input = submitApprovalSchema.parse(rawInput);
  const validProject = await repo.projectBelongsToTenant(input.projectId, actor.tenantId);
  if (!validProject) {
    throw new NotFoundError("Project not found", "PROJECT_NOT_FOUND");
  }
  return repo.createApproval({
    tenantId: actor.tenantId,
    projectId: input.projectId,
    milestoneId: input.milestoneId ?? null,
    title: input.title,
    comment: input.comment ?? null,
    submittedByUserId: actor.userId,
    requestId,
  });
}

export async function decideApproval(
  actor: { userId: string; tenantId: string; globalRole: "MASTER_ADMIN" | "EMPLOYEE" | "NONE" },
  approvalId: string,
  rawInput: unknown,
  requestId: string,
  repo: ApprovalRepo = prismaApprovalRepo,
): Promise<ApprovalRecord> {
  if (actor.globalRole !== "NONE") {
    throw new ForbiddenError("Only the client primary user can decide approvals", "FORBIDDEN");
  }
  const approval = await repo.findApprovalById(approvalId);
  if (!approval || approval.tenantId !== actor.tenantId) {
    throw new NotFoundError("Approval request not found", "APPROVAL_NOT_FOUND");
  }
  if (approval.status !== "PENDING") {
    throw new ConflictError("Approval has already been decided or withdrawn", "INVALID_TRANSITION");
  }

  const input = decideApprovalSchema.parse(rawInput);
  return repo.recordApprovalDecision({
    tenantId: actor.tenantId,
    approvalId: approval.id,
    decisionByUserId: actor.userId,
    status: input.decision,
    comment: input.comment ?? null,
    requestId,
  });
}

export async function submitChangeRequest(
  actor: { userId: string; tenantId: string },
  rawInput: unknown,
  requestId: string,
  repo: ApprovalRepo = prismaApprovalRepo,
): Promise<ChangeRequestRecord> {
  const input = createChangeRequestSchema.parse(rawInput);
  const validProject = await repo.projectBelongsToTenant(input.projectId, actor.tenantId);
  if (!validProject) {
    throw new NotFoundError("Project not found", "PROJECT_NOT_FOUND");
  }
  return repo.createChangeRequest({
    tenantId: actor.tenantId,
    projectId: input.projectId,
    requestedByUserId: actor.userId,
    title: input.title,
    description: input.description,
    requestId,
  });
}
