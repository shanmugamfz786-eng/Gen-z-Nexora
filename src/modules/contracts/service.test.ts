import { describe, expect, it } from "vitest";
import { ConflictError, NotFoundError } from "@/lib/errors";
import {
  addContractVersion,
  computeContentHash,
  createContract,
  generateContractPdfBuffer,
  transitionContractStatus,
  type ContractRecord,
  type ContractRepo,
} from "@/modules/contracts/service";

function createInMemoryContractRepo() {
  const store = new Map<string, ContractRecord>();
  let seq = 1;

  const repo: ContractRepo = {
    async createContractWithVersion(input) {
      const id = `ctr-${seq++}`;
      const verId = `ver-${seq++}`;
      const version = {
        id: verId,
        tenantId: input.tenantId,
        contractId: id,
        versionNumber: 1,
        bodyText: input.bodyText,
        contentHash: input.contentHash,
        createdAt: new Date(),
      };
      const contract: ContractRecord = {
        id,
        tenantId: input.tenantId,
        projectId: input.projectId,
        contractNumber: input.contractNumber,
        title: input.title,
        status: "DRAFT",
        currentVersionId: verId,
        createdAt: new Date(),
        versions: [version],
      };
      store.set(id, contract);
      return contract;
    },
    async findById(contractId) {
      return store.get(contractId) ?? null;
    },
    async listByTenant(tenantId) {
      return [...store.values()].filter((c) => c.tenantId === tenantId);
    },
    async appendImmutableVersion(input) {
      const c = store.get(input.contractId)!;
      const version = {
        id: `ver-${seq++}`,
        tenantId: input.tenantId,
        contractId: input.contractId,
        versionNumber: input.nextVersionNumber,
        bodyText: input.bodyText,
        contentHash: input.contentHash,
        createdAt: new Date(),
      };
      c.versions.push(version);
      c.currentVersionId = version.id;
      return version;
    },
    async updateStatus(input) {
      const c = store.get(input.contractId)!;
      c.status = input.status;
      return c;
    },
  };

  return { repo };
}

describe("contracts, immutable versions, PDF export & transitions", () => {
  const tenantA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const tenantB = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

  it("creates immutable versions with SHA-256 hashes, exports valid PDF, and enforces transitions", async () => {
    const { repo } = createInMemoryContractRepo();

    const created = await createContract(
      "admin-1",
      {
        tenantId: tenantA,
        contractNumber: "MSA-001",
        title: "Master Services Agreement",
        bodyText: "Initial scope and terms for Acme Corp.",
      },
      "req-1",
      repo,
    );

    expect(created.versions).toHaveLength(1);
    expect(created.versions[0]?.contentHash).toBe(
      computeContentHash("Initial scope and terms for Acme Corp."),
    );

    const v2 = await addContractVersion(
      "admin-1",
      created.id,
      { bodyText: "Updated scope and milestones for Acme Corp." },
      "req-2",
      repo,
    );
    expect(v2.versionNumber).toBe(2);

    const pdf = generateContractPdfBuffer({
      contractNumber: created.contractNumber,
      title: created.title,
      versionNumber: v2.versionNumber,
      contentHash: v2.contentHash,
      bodyText: v2.bodyText,
    });
    expect(pdf.toString("utf8").startsWith("%PDF-1.4")).toBe(true);

    // Invalid jump DRAFT -> ACCEPTED blocked
    await expect(
      transitionContractStatus(
        { userId: "client-a", globalRole: "NONE", tenantId: tenantA },
        created.id,
        { status: "ACCEPTED" },
        "req-3",
        repo,
      ),
    ).rejects.toBeInstanceOf(ConflictError);

    // Admin sends contract -> Client A accepts
    await transitionContractStatus(
      { userId: "admin-1", globalRole: "MASTER_ADMIN", tenantId: null },
      created.id,
      { status: "SENT" },
      "req-4",
      repo,
    );
    const accepted = await transitionContractStatus(
      { userId: "client-a", globalRole: "NONE", tenantId: tenantA },
      created.id,
      { status: "ACCEPTED" },
      "req-5",
      repo,
    );
    expect(accepted.status).toBe("ACCEPTED");

    // Accepted contract cannot receive new versions
    await expect(
      addContractVersion("admin-1", created.id, { bodyText: "Tamper attempt" }, "req-6", repo),
    ).rejects.toBeInstanceOf(ConflictError);

    // Cross-tenant access blocked
    await expect(
      transitionContractStatus(
        { userId: "client-b", globalRole: "NONE", tenantId: tenantB },
        created.id,
        { status: "ACCEPTED" },
        "req-7",
        repo,
      ),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});
