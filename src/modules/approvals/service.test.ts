import { describe, expect, it } from "vitest";
import { ConflictError, ForbiddenError, NotFoundError } from "@/lib/errors";
import {
  decideApproval,
  submitChangeRequest,
  submitDeliverableForApproval,
  type ApprovalRecord,
  type ApprovalRepo,
  type ChangeRequestRecord,
} from "@/modules/approvals/service";

function createInMemoryApprovalRepo(projectTenants: Record<string, string>) {
  const approvals = new Map<string, ApprovalRecord>();
  const changeRequests: ChangeRequestRecord[] = [];
  let seq = 1;

  const repo: ApprovalRepo = {
    async projectBelongsToTenant(projectId, tenantId) {
      return projectTenants[projectId] === tenantId;
    },
    async createApproval(input) {
      const id = `app-${seq++}`;
      const record: ApprovalRecord = {
        id,
        tenantId: input.tenantId,
        projectId: input.projectId,
        milestoneId: input.milestoneId,
        title: input.title,
        submittedByUserId: input.submittedByUserId,
        decisionByUserId: null,
        status: "PENDING",
        comment: input.comment,
        submittedAt: new Date(),
        decidedAt: null,
      };
      approvals.set(id, record);
      return record;
    },
    async findApprovalById(approvalId) {
      return approvals.get(approvalId) ?? null;
    },
    async listApprovalsByTenant(tenantId) {
      return [...approvals.values()].filter((a) => a.tenantId === tenantId);
    },
    async recordApprovalDecision(input) {
      const a = approvals.get(input.approvalId)!;
      a.status = input.status;
      a.decisionByUserId = input.decisionByUserId;
      a.comment = input.comment;
      a.decidedAt = new Date();
      return a;
    },
    async createChangeRequest(input) {
      const cr: ChangeRequestRecord = {
        id: `cr-${seq++}`,
        tenantId: input.tenantId,
        projectId: input.projectId,
        requestedByUserId: input.requestedByUserId,
        title: input.title,
        description: input.description,
        estimatedCost: null,
        estimatedDays: null,
        status: "SUBMITTED",
        createdAt: new Date(),
      };
      changeRequests.push(cr);
      return cr;
    },
    async listChangeRequestsByTenant(tenantId) {
      return changeRequests.filter((c) => c.tenantId === tenantId);
    },
  };

  return { repo };
}

describe("approvals & change requests", () => {
  const tenantA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const tenantB = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
  const projA = "11111111-1111-4111-8111-111111111111";

  it("enforces deliverable approval decisions, replay protection, and cross-tenant isolation", async () => {
    const { repo } = createInMemoryApprovalRepo({ [projA]: tenantA });
    const empA = { userId: "emp-1", tenantId: tenantA, globalRole: "EMPLOYEE" as const };
    const clientA = { userId: "client-a", tenantId: tenantA, globalRole: "NONE" as const };
    const clientB = { userId: "client-b", tenantId: tenantB, globalRole: "NONE" as const };

    const approval = await submitDeliverableForApproval(
      empA,
      { projectId: projA, title: "Phase 1 Design Deliverable" },
      "req-1",
      repo,
    );

    // Employee cannot decide an approval
    await expect(
      decideApproval(empA, approval.id, { decision: "APPROVED" }, "req-2", repo),
    ).rejects.toBeInstanceOf(ForbiddenError);

    // Client B cannot decide Tenant A's approval
    await expect(
      decideApproval(clientB, approval.id, { decision: "APPROVED" }, "req-3", repo),
    ).rejects.toBeInstanceOf(NotFoundError);

    // Client A approves
    const decided = await decideApproval(
      clientA,
      approval.id,
      { decision: "APPROVED", comment: "Looks great" },
      "req-4",
      repo,
    );
    expect(decided.status).toBe("APPROVED");

    // Re-deciding an already-decided approval is blocked
    await expect(
      decideApproval(clientA, approval.id, { decision: "CHANGES_REQUESTED" }, "req-5", repo),
    ).rejects.toBeInstanceOf(ConflictError);

    // Change request creation
    const cr = await submitChangeRequest(
      clientA,
      {
        projectId: projA,
        title: "Add SSO Integration",
        description: "Support SAML 2.0 enterprise single sign-on for internal staff.",
      },
      "req-6",
      repo,
    );
    expect(cr.status).toBe("SUBMITTED");
  });
});
