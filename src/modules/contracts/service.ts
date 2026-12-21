import crypto from "node:crypto";
import type { ContractStatus } from "@prisma/client";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ConflictError, ForbiddenError, NotFoundError } from "@/lib/errors";

export const createContractSchema = z.object({
  tenantId: z.string().uuid(),
  projectId: z.string().uuid().optional().nullable(),
  contractNumber: z.string().trim().min(2).max(64),
  title: z.string().trim().min(2).max(255),
  bodyText: z.string().trim().min(10).max(50_000),
});

export const addContractVersionSchema = z.object({
  bodyText: z.string().trim().min(10).max(50_000),
});

export const transitionContractSchema = z.object({
  status: z.enum(["IN_REVIEW", "SENT", "ACCEPTED", "EXPIRED", "CANCELLED"]),
});

const ALLOWED_TRANSITIONS: Record<ContractStatus, ContractStatus[]> = {
  DRAFT: ["IN_REVIEW", "SENT", "CANCELLED"],
  IN_REVIEW: ["SENT", "CANCELLED"],
  SENT: ["ACCEPTED", "EXPIRED", "CANCELLED"],
  ACCEPTED: [],
  SIGNED: [],
  EXPIRED: [],
  CANCELLED: [],
};

export interface ContractVersionRecord {
  id: string;
  tenantId: string;
  contractId: string;
  versionNumber: number;
  bodyText: string;
  contentHash: string;
  createdAt: Date;
}

export interface ContractRecord {
  id: string;
  tenantId: string;
  projectId: string | null;
  contractNumber: string;
  title: string;
  status: ContractStatus;
  currentVersionId: string | null;
  createdAt: Date;
  versions: ContractVersionRecord[];
}

export interface ContractRepo {
  createContractWithVersion(input: {
    tenantId: string;
    projectId: string | null;
    contractNumber: string;
    title: string;
    bodyText: string;
    contentHash: string;
    actorUserId: string;
    requestId: string;
  }): Promise<ContractRecord>;
  findById(contractId: string): Promise<ContractRecord | null>;
  listByTenant(tenantId: string): Promise<ContractRecord[]>;
  appendImmutableVersion(input: {
    tenantId: string;
    contractId: string;
    nextVersionNumber: number;
    bodyText: string;
    contentHash: string;
    actorUserId: string;
    requestId: string;
  }): Promise<ContractVersionRecord>;
  updateStatus(input: {
    tenantId: string;
    contractId: string;
    status: ContractStatus;
    actorUserId: string;
    requestId: string;
  }): Promise<ContractRecord>;
}

export function computeContentHash(bodyText: string): string {
  return crypto.createHash("sha256").update(bodyText, "utf8").digest("hex");
}

/**
 * Generates a minimal valid PDF 1.4 document buffer for contract export.
 */
export function generateContractPdfBuffer(input: {
  contractNumber: string;
  title: string;
  versionNumber: number;
  contentHash: string;
  bodyText: string;
}): Buffer {
  const escapePdf = (s: string) =>
    s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");

  const lines = [
    `Contract: ${input.contractNumber} - ${input.title}`,
    `Version: v${input.versionNumber} | SHA-256: ${input.contentHash}`,
    "------------------------------------------------------------",
    ...input.bodyText.split(/\r?\n/).slice(0, 40),
  ];

  const textOps = lines
    .map((line, i) => `BT /F1 10 Tf 50 ${750 - i * 16} Td (${escapePdf(line.slice(0, 95))}) Tj ET`)
    .join("\n");

  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${Buffer.byteLength(textOps, "utf8")} >>\nstream\n${textOps}\nendstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }
  const xrefOffset = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, "utf8");
}

export const prismaContractRepo: ContractRepo = {
  async createContractWithVersion(input) {
    const db = getDb();
    return db.$transaction(async (tx) => {
      const existing = await tx.contract.findUnique({
        where: {
          tenantId_contractNumber: {
            tenantId: input.tenantId,
            contractNumber: input.contractNumber,
          },
        },
        select: { id: true },
      });
      if (existing) {
        throw new ConflictError("Contract number already exists for this tenant", "DUPLICATE_CONTRACT");
      }

      const contract = await tx.contract.create({
        data: {
          tenantId: input.tenantId,
          projectId: input.projectId,
          contractNumber: input.contractNumber,
          title: input.title,
          status: "DRAFT",
          createdByUserId: input.actorUserId,
        },
      });

      const version = await tx.contractVersion.create({
        data: {
          tenantId: input.tenantId,
          contractId: contract.id,
          versionNumber: 1,
          bodyText: input.bodyText,
          contentHash: input.contentHash,
          createdByUserId: input.actorUserId,
        },
      });

      const updated = await tx.contract.update({
        where: { id: contract.id },
        data: { currentVersionId: version.id },
        include: { versions: { orderBy: { versionNumber: "asc" } } },
      });

      await tx.auditLog.create({
        data: {
          tenantId: input.tenantId,
          actorUserId: input.actorUserId,
          action: "CONTRACT_CREATED",
          targetType: "Contract",
          targetId: contract.id,
          requestId: input.requestId,
        },
      });

      return updated;
    });
  },

  async findById(contractId) {
    const db = getDb();
    return db.contract.findUnique({
      where: { id: contractId },
      include: { versions: { orderBy: { versionNumber: "asc" } } },
    });
  },

  async listByTenant(tenantId) {
    const db = getDb();
    return db.contract.findMany({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
      include: { versions: { orderBy: { versionNumber: "asc" } } },
    });
  },

  async appendImmutableVersion(input) {
    const db = getDb();
    return db.$transaction(async (tx) => {
      const version = await tx.contractVersion.create({
        data: {
          tenantId: input.tenantId,
          contractId: input.contractId,
          versionNumber: input.nextVersionNumber,
          bodyText: input.bodyText,
          contentHash: input.contentHash,
          createdByUserId: input.actorUserId,
        },
      });

      await tx.contract.update({
        where: { id: input.contractId },
        data: { currentVersionId: version.id },
      });

      await tx.auditLog.create({
        data: {
          tenantId: input.tenantId,
          actorUserId: input.actorUserId,
          action: "CONTRACT_VERSION_CREATED",
          targetType: "ContractVersion",
          targetId: version.id,
          requestId: input.requestId,
        },
      });

      return version;
    });
  },

  async updateStatus(input) {
    const db = getDb();
    return db.$transaction(async (tx) => {
      const updated = await tx.contract.update({
        where: { id: input.contractId },
        data: { status: input.status },
        include: { versions: { orderBy: { versionNumber: "asc" } } },
      });

      await tx.auditLog.create({
        data: {
          tenantId: input.tenantId,
          actorUserId: input.actorUserId,
          action: "CONTRACT_STATUS_UPDATED",
          targetType: "Contract",
          targetId: input.contractId,
          requestId: input.requestId,
          metadataJson: { status: input.status },
        },
      });

      return updated;
    });
  },
};

export async function createContract(
  actorUserId: string,
  rawInput: unknown,
  requestId: string,
  repo: ContractRepo = prismaContractRepo,
): Promise<ContractRecord> {
  const input = createContractSchema.parse(rawInput);
  return repo.createContractWithVersion({
    tenantId: input.tenantId,
    projectId: input.projectId ?? null,
    contractNumber: input.contractNumber,
    title: input.title,
    bodyText: input.bodyText,
    contentHash: computeContentHash(input.bodyText),
    actorUserId,
    requestId,
  });
}

export async function addContractVersion(
  actorUserId: string,
  contractId: string,
  rawInput: unknown,
  requestId: string,
  repo: ContractRepo = prismaContractRepo,
): Promise<ContractVersionRecord> {
  const contract = await repo.findById(contractId);
  if (!contract) {
    throw new NotFoundError("Contract not found", "CONTRACT_NOT_FOUND");
  }
  if (contract.status === "ACCEPTED" || contract.status === "SIGNED" || contract.status === "CANCELLED") {
    throw new ConflictError("Finalized contract cannot receive new versions", "CONTRACT_IMMUTABLE");
  }
  const input = addContractVersionSchema.parse(rawInput);
  const nextVersionNumber =
    contract.versions.reduce((max, v) => Math.max(max, v.versionNumber), 0) + 1;

  return repo.appendImmutableVersion({
    tenantId: contract.tenantId,
    contractId: contract.id,
    nextVersionNumber,
    bodyText: input.bodyText,
    contentHash: computeContentHash(input.bodyText),
    actorUserId,
    requestId,
  });
}

export async function transitionContractStatus(
  actor: { userId: string; globalRole: "MASTER_ADMIN" | "EMPLOYEE" | "NONE"; tenantId: string | null },
  contractId: string,
  rawInput: unknown,
  requestId: string,
  repo: ContractRepo = prismaContractRepo,
): Promise<ContractRecord> {
  const contract = await repo.findById(contractId);
  if (!contract || (actor.tenantId && contract.tenantId !== actor.tenantId)) {
    throw new NotFoundError("Contract not found", "CONTRACT_NOT_FOUND");
  }

  const input = transitionContractSchema.parse(rawInput);
  if (input.status === "ACCEPTED" && actor.globalRole !== "NONE" && actor.globalRole !== "MASTER_ADMIN") {
    throw new ForbiddenError("Only client primary or admin can accept", "FORBIDDEN");
  }
  if (input.status !== "ACCEPTED" && actor.globalRole !== "MASTER_ADMIN") {
    throw new ForbiddenError("Only Master Admin can perform this transition", "FORBIDDEN");
  }

  const allowedNext = ALLOWED_TRANSITIONS[contract.status] ?? [];
  if (!allowedNext.includes(input.status)) {
    throw new ConflictError(
      `Invalid contract transition from ${contract.status} to ${input.status}`,
      "INVALID_TRANSITION",
    );
  }

  return repo.updateStatus({
    tenantId: contract.tenantId,
    contractId: contract.id,
    status: input.status,
    actorUserId: actor.userId,
    requestId,
  });
}
