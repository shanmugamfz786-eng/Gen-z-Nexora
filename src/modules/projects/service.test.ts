import { describe, expect, it } from "vitest";
import { ConflictError, ForbiddenError, NotFoundError } from "@/lib/errors";
import {
  addAuthorizedMilestone,
  assignProjectMember,
  createAdminProject,
  getAuthorizedProjectDetail,
  updateAuthorizedProjectProgress,
  type MilestoneRecord,
  type ProjectDetailRecord,
  type ProjectRepo,
} from "@/modules/projects/service";

function createInMemoryProjectRepo() {
  const projects = new Map<string, ProjectDetailRecord>();
  let seq = 1;

  const repo: ProjectRepo = {
    async createProject(input) {
      for (const p of projects.values()) {
        if (p.tenantId === input.tenantId && p.projectCode === input.projectCode) {
          throw new ConflictError("Duplicate project code", "DUPLICATE_PROJECT_CODE");
        }
      }
      const id = `11111111-1111-4111-8111-${String(seq++).padStart(12, "0")}`;
      const record: ProjectDetailRecord = {
        id,
        tenantId: input.tenantId,
        projectCode: input.projectCode,
        title: input.title,
        description: input.description,
        status: "NOT_STARTED",
        progress: 0,
        startDate: input.startDate,
        dueDate: input.dueDate,
        createdAt: new Date(),
        milestones: [],
        members: [],
      };
      projects.set(id, record);
      return record;
    },
    async findProjectById(projectId) {
      return projects.get(projectId) ?? null;
    },
    async listProjectsByTenant(tenantId) {
      return [...projects.values()].filter((p) => p.tenantId === tenantId);
    },
    async listProjectsForEmployee(userId, tenantId) {
      return [...projects.values()].filter(
        (p) => (!tenantId || p.tenantId === tenantId) && p.members.some((m) => m.userId === userId),
      );
    },
    async isProjectMember(tenantId, projectId, userId) {
      const p = projects.get(projectId);
      if (!p || p.tenantId !== tenantId) return false;
      return p.members.some((m) => m.userId === userId);
    },
    async assignMember(input) {
      const p = projects.get(input.projectId)!;
      const existing = p.members.find((m) => m.userId === input.userId);
      if (existing) {
        existing.role = input.role;
      } else {
        p.members.push({ userId: input.userId, role: input.role });
      }
    },
    async updateProgress(input) {
      const p = projects.get(input.projectId)!;
      if (input.progress !== undefined) p.progress = input.progress;
      if (input.status !== undefined) p.status = input.status;
      return p;
    },
    async createMilestone(input) {
      const p = projects.get(input.projectId)!;
      const milestone: MilestoneRecord = {
        id: `22222222-2222-4222-8222-${String(seq++).padStart(12, "0")}`,
        tenantId: input.tenantId,
        projectId: input.projectId,
        title: input.title,
        description: input.description,
        status: "PENDING",
        dueDate: input.dueDate,
        completedAt: null,
        sortOrder: input.sortOrder,
      };
      p.milestones.push(milestone);
      return milestone;
    },
  };

  return { repo };
}

describe("projects & milestones role + tenant isolation", () => {
  const tenantA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const tenantB = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
  const emp1 = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1";
  const emp2 = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee2";
  const adminActor = {
    userId: "admin-1",
    globalRole: "MASTER_ADMIN" as const,
    resolvedTenantId: null,
  };

  it("enforces client tenant isolation and read-only progress rules", async () => {
    const { repo } = createInMemoryProjectRepo();

    const projA = await createAdminProject(
      adminActor,
      { tenantId: tenantA, projectCode: "PRJ-A1", title: "Acme AI" },
      "req-1",
      repo,
    );
    const projB = await createAdminProject(
      adminActor,
      { tenantId: tenantB, projectCode: "PRJ-B1", title: "Northstar AI" },
      "req-2",
      repo,
    );

    const clientA = {
      userId: "client-a",
      globalRole: "NONE" as const,
      resolvedTenantId: tenantA,
    };

    // Client A can view Tenant A project
    const detail = await getAuthorizedProjectDetail(clientA, projA.id, repo);
    expect(detail.title).toBe("Acme AI");

    // Client A cannot view Tenant B project by guessing ID
    await expect(getAuthorizedProjectDetail(clientA, projB.id, repo)).rejects.toBeInstanceOf(
      NotFoundError,
    );

    // Client A cannot update internal project progress or create milestones
    await expect(
      updateAuthorizedProjectProgress(clientA, projA.id, { progress: 90 }, "req-3", repo),
    ).rejects.toBeInstanceOf(ForbiddenError);

    await expect(
      addAuthorizedMilestone(clientA, projA.id, { title: "Hack" }, "req-4", repo),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("restricts employees to assigned projects only", async () => {
    const { repo } = createInMemoryProjectRepo();

    const proj1 = await createAdminProject(
      adminActor,
      { tenantId: tenantA, projectCode: "PRJ-1", title: "Assigned Project" },
      "req-1",
      repo,
    );
    const proj2 = await createAdminProject(
      adminActor,
      { tenantId: tenantA, projectCode: "PRJ-2", title: "Unassigned Project" },
      "req-2",
      repo,
    );

    await assignProjectMember(
      adminActor,
      proj1.id,
      { userId: emp1, role: "CONTRIBUTOR" },
      "req-3",
      repo,
    );

    const employee1 = {
      userId: emp1,
      globalRole: "EMPLOYEE" as const,
      resolvedTenantId: tenantA,
    };
    const employee2 = {
      userId: emp2,
      globalRole: "EMPLOYEE" as const,
      resolvedTenantId: tenantA,
    };

    // Employee 1 can update assigned proj1 & add milestone
    const updated = await updateAuthorizedProjectProgress(
      employee1,
      proj1.id,
      { progress: 45, status: "IN_PROGRESS" },
      "req-4",
      repo,
    );
    expect(updated.progress).toBe(45);

    const milestone = await addAuthorizedMilestone(
      employee1,
      proj1.id,
      { title: "Architecture Sign-off" },
      "req-5",
      repo,
    );
    expect(milestone.title).toBe("Architecture Sign-off");

    // Employee 1 cannot access unassigned proj2
    await expect(getAuthorizedProjectDetail(employee1, proj2.id, repo)).rejects.toBeInstanceOf(
      NotFoundError,
    );

    // Unassigned Employee 2 cannot access proj1
    await expect(
      updateAuthorizedProjectProgress(employee2, proj1.id, { progress: 100 }, "req-6", repo),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});
