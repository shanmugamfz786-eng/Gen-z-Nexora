import crypto from "node:crypto";
import type { DocumentStatus, DocumentVisibility } from "@prisma/client";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { BadRequestError, ForbiddenError, NotFoundError } from "@/lib/errors";
import { verifyImageMagicBytes } from "@/modules/branding/service";
import {
  createPresignedObjectUrl,
  type PrivateStorageConfig,
} from "@/modules/documents/storage";

export const MAX_DOCUMENT_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

export const ALLOWED_DOCUMENT_MIME_TYPES = new Set<string>([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "text/plain",
  "text/csv",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
]);

export const uploadIntentSchema = z.object({
  projectId: z.string().uuid().optional().nullable(),
  documentId: z.string().uuid().optional().nullable(),
  name: z.string().trim().min(1, "Filename is required").max(255),
  category: z.string().trim().min(2).max(64).default("GENERAL"),
  mimeType: z.string().trim().min(3).max(128),
  sizeBytes: z.number().int().positive().max(MAX_DOCUMENT_SIZE_BYTES),
  visibility: z.enum(["CLIENT_AND_TEAM", "INTERNAL_ONLY"]).default("CLIENT_AND_TEAM"),
});

export const completeUploadSchema = z.object({
  documentId: z.string().uuid(),
  checksumSha256: z.string().trim().regex(/^[a-fA-F0-9]{64}$/).optional().nullable(),
  headerBytesBase64: z.string().trim().max(512).optional().nullable(),
});

export interface DocumentRecord {
  id: string;
  tenantId: string;
  projectId: string | null;
  uploadedByUserId: string;
  name: string;
  category: string;
  mimeType: string;
  sizeBytes: number;
  storageObjectKey: string;
  visibility: DocumentVisibility;
  status: DocumentStatus;
  createdAt: Date;
}

export interface DocumentActor {
  userId: string;
  tenantId: string;
  globalRole: "MASTER_ADMIN" | "EMPLOYEE" | "NONE";
}

export interface DocumentRepo {
  projectBelongsToTenant(projectId: string, tenantId: string): Promise<boolean>;
  isEmployeeAssignedToProject(projectId: string, tenantId: string, userId: string): Promise<boolean>;
  createQuarantinedDocument(input: {
    tenantId: string;
    projectId: string | null;
    uploadedByUserId: string;
    name: string;
    category: string;
    mimeType: string;
    sizeBytes: number;
    storageObjectKey: string;
    visibility: DocumentVisibility;
    requestId: string;
  }): Promise<DocumentRecord>;
  findById(documentId: string): Promise<DocumentRecord | null>;
  listForTenant(input: {
    tenantId: string;
    projectId?: string;
    includeInternal: boolean;
  }): Promise<DocumentRecord[]>;
  activateDocument(input: {
    documentId: string;
    tenantId: string;
    checksumSha256: string | null;
    actorUserId: string;
    requestId: string;
  }): Promise<DocumentRecord>;
  recordDownloadAudit(input: {
    documentId: string;
    tenantId: string;
    actorUserId: string;
    requestId: string;
  }): Promise<void>;
}

export function sanitizeFileName(rawName: string): string {
  if (rawName.includes("..") || /[/\\]/.test(rawName)) {
    throw new BadRequestError("Invalid filename", "INVALID_FILENAME");
  }
  return rawName.replace(/[^\w.\- ]+/g, "_").slice(0, 200);
}

export function verifyDocumentMagicBytes(bytes: Uint8Array, mimeType: string): boolean {
  if (mimeType === "application/pdf") {
    // %PDF-
    return (
      bytes.length >= 5 &&
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46 &&
      bytes[4] === 0x2d
    );
  }

  if (mimeType.startsWith("image/")) {
    return verifyImageMagicBytes(bytes, mimeType);
  }

  if (
    mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    mimeType === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  ) {
    // ZIP/OOXML signature: PK\x03\x04
    return (
      bytes.length >= 4 &&
      bytes[0] === 0x50 &&
      bytes[1] === 0x4b &&
      bytes[2] === 0x03 &&
      bytes[3] === 0x04
    );
  }

  if (mimeType === "text/plain" || mimeType === "text/csv") {
    // Reject obvious binary/executable headers (MZ, ELF)
    if (bytes.length >= 2 && bytes[0] === 0x4d && bytes[1] === 0x5a) return false;
    if (bytes.length >= 4 && bytes[0] === 0x7f && bytes[1] === 0x45 && bytes[2] === 0x4c && bytes[3] === 0x46) {
      return false;
    }
    return true;
  }

  return false;
}

export const prismaDocumentRepo: DocumentRepo = {
  async projectBelongsToTenant(projectId, tenantId) {
    const db = getDb();
    const p = await db.project.findFirst({
      where: { id: projectId, tenantId },
      select: { id: true },
    });
    return Boolean(p);
  },

  async isEmployeeAssignedToProject(projectId, tenantId, userId) {
    const db = getDb();
    const m = await db.projectMember.findUnique({
      where: { tenantId_projectId_userId: { tenantId, projectId, userId } },
      select: { id: true },
    });
    return Boolean(m);
  },

  async createQuarantinedDocument(input) {
    const db = getDb();
    return db.$transaction(async (tx) => {
      const doc = await tx.document.create({
        data: {
          tenantId: input.tenantId,
          projectId: input.projectId,
          uploadedByUserId: input.uploadedByUserId,
          name: input.name,
          category: input.category,
          mimeType: input.mimeType,
          sizeBytes: BigInt(input.sizeBytes),
          storageObjectKey: input.storageObjectKey,
          visibility: input.visibility,
          status: "QUARANTINED",
        },
      });

      await tx.documentVersion.create({
        data: {
          tenantId: input.tenantId,
          documentId: doc.id,
          versionNumber: 1,
          storageObjectKey: input.storageObjectKey,
          sizeBytes: BigInt(input.sizeBytes),
          uploadedByUserId: input.uploadedByUserId,
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId: input.tenantId,
          actorUserId: input.uploadedByUserId,
          action: "DOCUMENT_UPLOAD_INTENT",
          targetType: "Document",
          targetId: doc.id,
          requestId: input.requestId,
        },
      });

      return { ...doc, sizeBytes: Number(doc.sizeBytes) };
    });
  },

  async findById(documentId) {
    const db = getDb();
    const doc = await db.document.findUnique({ where: { id: documentId } });
    if (!doc) return null;
    return { ...doc, sizeBytes: Number(doc.sizeBytes) };
  },

  async listForTenant(input) {
    const db = getDb();
    const docs = await db.document.findMany({
      where: {
        tenantId: input.tenantId,
        ...(input.projectId ? { projectId: input.projectId } : {}),
        ...(input.includeInternal ? {} : { visibility: "CLIENT_AND_TEAM" }),
        status: { not: "ARCHIVED" },
      },
      orderBy: { createdAt: "desc" },
    });
    return docs.map((d) => ({ ...d, sizeBytes: Number(d.sizeBytes) }));
  },

  async activateDocument(input) {
    const db = getDb();
    return db.$transaction(async (tx) => {
      const updated = await tx.document.update({
        where: { id: input.documentId },
        data: {
          status: "ACTIVE",
          checksumSha256: input.checksumSha256,
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId: input.tenantId,
          actorUserId: input.actorUserId,
          action: "DOCUMENT_ACTIVATED",
          targetType: "Document",
          targetId: updated.id,
          requestId: input.requestId,
        },
      });

      return { ...updated, sizeBytes: Number(updated.sizeBytes) };
    });
  },

  async recordDownloadAudit(input) {
    const db = getDb();
    await db.auditLog.create({
      data: {
        tenantId: input.tenantId,
        actorUserId: input.actorUserId,
        action: "DOCUMENT_DOWNLOADED",
        targetType: "Document",
        targetId: input.documentId,
        requestId: input.requestId,
      },
    });
  },
};

export async function createDocumentUploadIntent(
  actor: DocumentActor,
  rawInput: unknown,
  requestId: string,
  options: { repo?: DocumentRepo; storageConfig?: PrivateStorageConfig } = {},
) {
  const repo = options.repo ?? prismaDocumentRepo;
  const input = uploadIntentSchema.parse(rawInput);

  if (!ALLOWED_DOCUMENT_MIME_TYPES.has(input.mimeType)) {
    throw new BadRequestError("File type is not permitted", "DISALLOWED_FILE_TYPE");
  }

  if (actor.globalRole === "NONE" && input.visibility === "INTERNAL_ONLY") {
    throw new ForbiddenError("Clients cannot upload internal-only documents", "FORBIDDEN");
  }

  const safeName = sanitizeFileName(input.name);

  if (input.projectId) {
    const belongs = await repo.projectBelongsToTenant(input.projectId, actor.tenantId);
    if (!belongs) {
      throw new NotFoundError("Project not found", "PROJECT_NOT_FOUND");
    }
    if (actor.globalRole === "EMPLOYEE") {
      const assigned = await repo.isEmployeeAssignedToProject(
        input.projectId,
        actor.tenantId,
        actor.userId,
      );
      if (!assigned) {
        throw new NotFoundError("Project not found", "PROJECT_NOT_FOUND");
      }
    }
  }

  const objectKey = `tenants/${actor.tenantId}/documents/${crypto.randomUUID()}`;
  const document = await repo.createQuarantinedDocument({
    tenantId: actor.tenantId,
    projectId: input.projectId ?? null,
    uploadedByUserId: actor.userId,
    name: safeName,
    category: input.category,
    mimeType: input.mimeType,
    sizeBytes: input.sizeBytes,
    storageObjectKey: objectKey,
    visibility: input.visibility,
    requestId,
  });

  const signedUpload = createPresignedObjectUrl({
    method: "PUT",
    objectKey,
    expiresInSeconds: 600,
    config: options.storageConfig,
  });

  return {
    document,
    uploadUrl: signedUpload.url,
    expiresAt: signedUpload.expiresAt,
  };
}

export async function completeDocumentUpload(
  actor: DocumentActor,
  rawInput: unknown,
  requestId: string,
  options: { repo?: DocumentRepo } = {},
): Promise<DocumentRecord> {
  const repo = options.repo ?? prismaDocumentRepo;
  const input = completeUploadSchema.parse(rawInput);

  const doc = await repo.findById(input.documentId);
  if (!doc || doc.tenantId !== actor.tenantId) {
    throw new NotFoundError("Document not found", "DOCUMENT_NOT_FOUND");
  }

  if (actor.globalRole !== "MASTER_ADMIN" && doc.uploadedByUserId !== actor.userId) {
    throw new ForbiddenError("Only the uploader can complete this upload", "FORBIDDEN");
  }

  if (input.headerBytesBase64) {
    const bytes = Uint8Array.from(Buffer.from(input.headerBytesBase64, "base64"));
    if (!verifyDocumentMagicBytes(bytes, doc.mimeType)) {
      throw new BadRequestError(
        "File signature does not match declared MIME type; document remains quarantined",
        "SIGNATURE_MISMATCH",
      );
    }
  }

  return repo.activateDocument({
    documentId: doc.id,
    tenantId: actor.tenantId,
    checksumSha256: input.checksumSha256 ?? null,
    actorUserId: actor.userId,
    requestId,
  });
}

export async function getAuthorizedDocumentDownloadUrl(
  actor: DocumentActor,
  documentId: string,
  requestId: string,
  options: { repo?: DocumentRepo; storageConfig?: PrivateStorageConfig } = {},
): Promise<{ downloadUrl: string; expiresAt: Date; document: DocumentRecord }> {
  const repo = options.repo ?? prismaDocumentRepo;
  const doc = await repo.findById(documentId);

  if (!doc || doc.tenantId !== actor.tenantId) {
    throw new NotFoundError("Document not found", "DOCUMENT_NOT_FOUND");
  }

  if (actor.globalRole === "NONE" && doc.visibility === "INTERNAL_ONLY") {
    throw new NotFoundError("Document not found", "DOCUMENT_NOT_FOUND");
  }

  if (actor.globalRole === "EMPLOYEE" && doc.projectId) {
    const assigned = await repo.isEmployeeAssignedToProject(
      doc.projectId,
      actor.tenantId,
      actor.userId,
    );
    if (!assigned) {
      throw new NotFoundError("Document not found", "DOCUMENT_NOT_FOUND");
    }
  }

  if (doc.status !== "ACTIVE") {
    throw new ForbiddenError(
      "Document is quarantined or archived and cannot be downloaded",
      "DOCUMENT_UNAVAILABLE",
    );
  }

  const signed = createPresignedObjectUrl({
    method: "GET",
    objectKey: doc.storageObjectKey,
    expiresInSeconds: 120,
    responseContentDisposition: `attachment; filename="${doc.name.replace(/"/g, "")}"`,
    config: options.storageConfig,
  });

  await repo.recordDownloadAudit({
    documentId: doc.id,
    tenantId: actor.tenantId,
    actorUserId: actor.userId,
    requestId,
  });

  return {
    downloadUrl: signed.url,
    expiresAt: signed.expiresAt,
    document: doc,
  };
}
