import { describe, expect, it } from "vitest";
import { ZodError } from "zod";
import { BadRequestError, ForbiddenError, NotFoundError } from "@/lib/errors";
import {
  completeDocumentUpload,
  createDocumentUploadIntent,
  getAuthorizedDocumentDownloadUrl,
  MAX_DOCUMENT_SIZE_BYTES,
  type DocumentRecord,
  type DocumentRepo,
} from "@/modules/documents/service";
import {
  createPresignedObjectUrl,
  isSignedUrlExpired,
  type PrivateStorageConfig,
} from "@/modules/documents/storage";

const STORAGE_CONFIG: PrivateStorageConfig = {
  endpoint: "https://s3.example.internal",
  region: "us-east-1",
  bucket: "nexora-private",
  accessKey: "AKIA_TEST",
  secretKey: "SECRET_TEST_KEY",
};

function createInMemoryDocumentRepo(projectTenants: Record<string, string>) {
  const docs = new Map<string, DocumentRecord>();
  let seq = 1;

  const repo: DocumentRepo = {
    async projectBelongsToTenant(projectId, tenantId) {
      return projectTenants[projectId] === tenantId;
    },
    async isEmployeeAssignedToProject() {
      return true;
    },
    async createQuarantinedDocument(input) {
      const id = `33333333-3333-4333-8333-${String(seq++).padStart(12, "0")}`;
      const record: DocumentRecord = {
        id,
        tenantId: input.tenantId,
        projectId: input.projectId,
        uploadedByUserId: input.uploadedByUserId,
        name: input.name,
        category: input.category,
        mimeType: input.mimeType,
        sizeBytes: input.sizeBytes,
        storageObjectKey: input.storageObjectKey,
        visibility: input.visibility,
        status: "QUARANTINED",
        createdAt: new Date(),
      };
      docs.set(id, record);
      return record;
    },
    async findById(documentId) {
      return docs.get(documentId) ?? null;
    },
    async listForTenant(input) {
      return [...docs.values()].filter(
        (d) =>
          d.tenantId === input.tenantId &&
          (input.includeInternal || d.visibility === "CLIENT_AND_TEAM"),
      );
    },
    async activateDocument(input) {
      const doc = docs.get(input.documentId)!;
      doc.status = "ACTIVE";
      return doc;
    },
    async recordDownloadAudit() {},
  };

  return { repo };
}

describe("document upload, quarantine, and cross-tenant isolation", () => {
  const tenantA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const tenantB = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
  const projA = "11111111-1111-4111-8111-111111111111";

  it("rejects disallowed MIME types, oversized files, and client INTERNAL_ONLY uploads", async () => {
    const { repo } = createInMemoryDocumentRepo({ [projA]: tenantA });
    const clientA = { userId: "user-a", tenantId: tenantA, globalRole: "NONE" as const };

    await expect(
      createDocumentUploadIntent(
        clientA,
        { name: "evil.html", mimeType: "text/html", sizeBytes: 100 },
        "req-1",
        { repo, storageConfig: STORAGE_CONFIG },
      ),
    ).rejects.toBeInstanceOf(BadRequestError);

    await expect(
      createDocumentUploadIntent(
        clientA,
        { name: "huge.pdf", mimeType: "application/pdf", sizeBytes: MAX_DOCUMENT_SIZE_BYTES + 1 },
        "req-2",
        { repo, storageConfig: STORAGE_CONFIG },
      ),
    ).rejects.toBeInstanceOf(ZodError);

    await expect(
      createDocumentUploadIntent(
        clientA,
        {
          name: "secret.pdf",
          mimeType: "application/pdf",
          sizeBytes: 500,
          visibility: "INTERNAL_ONLY",
        },
        "req-3",
        { repo, storageConfig: STORAGE_CONFIG },
      ),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("quarantines uploads, rejects signature mismatch, and blocks cross-tenant/internal downloads", async () => {
    const { repo } = createInMemoryDocumentRepo({ [projA]: tenantA });
    const clientA = { userId: "user-a", tenantId: tenantA, globalRole: "NONE" as const };
    const clientB = { userId: "user-b", tenantId: tenantB, globalRole: "NONE" as const };
    const adminA = { userId: "admin-1", tenantId: tenantA, globalRole: "MASTER_ADMIN" as const };

    const intent = await createDocumentUploadIntent(
      clientA,
      { projectId: projA, name: "spec.pdf", mimeType: "application/pdf", sizeBytes: 1024 },
      "req-1",
      { repo, storageConfig: STORAGE_CONFIG },
    );
    expect(intent.document.status).toBe("QUARANTINED");

    // Quarantined file cannot be downloaded
    await expect(
      getAuthorizedDocumentDownloadUrl(clientA, intent.document.id, "req-2", {
        repo,
        storageConfig: STORAGE_CONFIG,
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);

    // Disguised HTML fails PDF magic-byte verification
    const htmlBase64 = Buffer.from("<script>alert(1)</script>").toString("base64");
    await expect(
      completeDocumentUpload(
        clientA,
        { documentId: intent.document.id, headerBytesBase64: htmlBase64 },
        "req-3",
        { repo },
      ),
    ).rejects.toBeInstanceOf(BadRequestError);

    // Real PDF header activates document
    const pdfBase64 = Buffer.from("%PDF-1.7\n").toString("base64");
    const activated = await completeDocumentUpload(
      clientA,
      { documentId: intent.document.id, headerBytesBase64: pdfBase64 },
      "req-4",
      { repo },
    );
    expect(activated.status).toBe("ACTIVE");

    // Client A gets signed download URL
    const dl = await getAuthorizedDocumentDownloadUrl(clientA, activated.id, "req-5", {
      repo,
      storageConfig: STORAGE_CONFIG,
    });
    expect(dl.downloadUrl).toContain("X-Amz-Signature=");
    expect(dl.downloadUrl).toContain("response-content-disposition=attachment");

    // Client B cannot download Client A's document
    await expect(
      getAuthorizedDocumentDownloadUrl(clientB, activated.id, "req-6", {
        repo,
        storageConfig: STORAGE_CONFIG,
      }),
    ).rejects.toBeInstanceOf(NotFoundError);

    // Internal-only document uploaded by admin is hidden from Client A
    const internal = await createDocumentUploadIntent(
      adminA,
      {
        projectId: projA,
        name: "internal-notes.pdf",
        mimeType: "application/pdf",
        sizeBytes: 512,
        visibility: "INTERNAL_ONLY",
      },
      "req-7",
      { repo, storageConfig: STORAGE_CONFIG },
    );
    await completeDocumentUpload(
      adminA,
      { documentId: internal.document.id, headerBytesBase64: pdfBase64 },
      "req-8",
      { repo },
    );
    await expect(
      getAuthorizedDocumentDownloadUrl(clientA, internal.document.id, "req-9", {
        repo,
        storageConfig: STORAGE_CONFIG,
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("detects expired presigned URLs", () => {
    const issuedAt = new Date("2026-01-01T00:00:00.000Z");
    const { url } = createPresignedObjectUrl({
      method: "GET",
      objectKey: "tenants/t1/documents/d1",
      expiresInSeconds: 60,
      config: STORAGE_CONFIG,
      now: issuedAt,
    });

    expect(isSignedUrlExpired(url, new Date("2026-01-01T00:00:30.000Z"))).toBe(false);
    expect(isSignedUrlExpired(url, new Date("2026-01-01T00:02:00.000Z"))).toBe(true);
  });
});
