import type { MilestoneStatus, ProjectMemberRole, ProjectStatus } from "@prisma/client";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ConflictError, ForbiddenError, NotFoundError } from "@/lib/errors";

export const createProjectSchema = z.object({
  tenantId: z.string().uuid("Valid tenantId is required"),
  projectCode: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .regex(/^[A-Za-z0-9_-]+$/, "Project code must be alphanumeric with - or _"),
  title: z.string().trim().min(2, "Project title is required").max(255),
  description: z.string().trim().max(5000).optional().nullable(),
  startDate: z.string().trim().optional().nullable(),
  dueDate: z.string().trim().optional().nullable(),
});

export const updateProjectProgressSchema = z.object({
  progress: z.number().int().min(0).max(100).optional(),
  status: z
    .enum([
      "NOT_STARTED",
      "PLANNING",
      "IN_PROGRESS",
      "REVIEW",
      "CLIENT_APPROVAL",
      "ON_HOLD",
      "COMPLETED",
      "CANCELLED",
    ])
    .optional(),
});

export const assignProjectMemberSchema = z.object({
  userId: z.string().uuid("Valid userId is required"),
  role: z.enum(["OWNER", "CONTRIBUTOR", "CLIENT_VIEWER"]).default("CONTRIBUTOR"),
});

export const createMilestoneSchema = z.object({
  title: z.string().trim().min(2, "Milestone title is required").max(255),
  description: z.string().trim().max(2000).optional().nullable(),
  dueDate: z.string().trim().optional().nullable(),
  sortOrder: z.number().int().min(0).max(10000).default(0),
});

export const updateMilestoneSchema = z.object({
  status: z.enum(["PENDING", "IN_PROGRESS", "READY_FOR_REVIEW", "APPROVED", "BLOCKED"]),
});

export interface ProjectRecord {
  id: string;
  tenantId: string;
  projectCode: string;
  title: string;
  description: string | null;
  status: ProjectStatus;
  progress: number;
  startDate: Date | null;
  dueDate: Date | null;
  createdAt: Date;
}

export interface MilestoneRecord {
  id: string;
  tenantId: string;
  projectId: string;
  title: string;
  description: string | null;
  status: MilestoneStatus;
  dueDate: Date | null;
  completedAt: Date | null;
  sortOrder: number;
}

export interface ProjectDetailRecord extends ProjectRecord {
  milestones: MilestoneRecord[];
  members: Array<{
    userId: string;
    role: ProjectMemberRole;
  }>;
}

export interface ProjectActor {
  userId: string;
  globalRole: "MASTER_ADMIN" | "EMPLOYEE" | "NONE";
  /**
   * When on a tenant subdomain, the server-resolved tenant ID.
   * Null only on the central admin/company portal host.
   */
  resolvedTenantId: string | null;
}

export interface ProjectRepo {
  createProject(input: {
    tenantId: string;
    projectCode: string;
    title: string;
    description: string | null;
    startDate: Date | null;
    dueDate: Date | null;
    actorUserId: string;
    requestId: string;
  }): Promise<ProjectRecord>;
  findProjectById(projectId: string): Promise<ProjectDetailRecord | null>;
  listProjectsByTenant(tenantId: string): Promise<ProjectRecord[]>;
  listProjectsForEmployee(userId: string, tenantId: string | null): Promise<ProjectRecord[]>;
  isProjectMember(tenantId: string, projectId: string, userId: string): Promise<boolean>;
  assignMember(input: {
    tenantId: string;
    projectId: string;
    userId: string;
    role: ProjectMemberRole;
    actorUserId: string;
    requestId: string;
  }): Promise<void>;
  updateProgress(input: {
    tenantId: string;
    projectId: string;
    progress?: number;
    status?: ProjectStatus;
    actorUserId: string;
    requestId: string;
  }): Promise<ProjectRecord>;
  createMilestone(input: {
    tenantId: string;
    projectId: string;
    title: string;
    description: string | null;
    dueDate: Date | null;
    sortOrder: number;
    actorUserId: string;
    requestId: string;
  }): Promise<MilestoneRecord>;
}

function parseDateOrNull(value: string | null | undefined): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export const prismaProjectRepo: ProjectRepo = {
  async createProject(input) {
    const db = getDb();
    return db.$transaction(async (tx) => {
      const existing = await tx.project.findUnique({
        where: {
          tenantId_projectCode: {
            tenantId: input.tenantId,
            projectCode: input.projectCode,
          },
        },
        select: { id: true },
      });
      if (existing) {
        throw new ConflictError("Project code already exists for this tenant", "DUPLICATE_PROJECT_CODE");
      }

      const project = await tx.project.create({
        data: {
          tenantId: input.tenantId,
          projectCode: input.projectCode,
          title: input.title,
          description: input.description,
          startDate: input.startDate,
          dueDate: input.dueDate,
          createdByUserId: input.actorUserId,
        },
        select: {
          id: true,
          tenantId: true,
          projectCode: true,
          title: true,
          description: true,
          status: true,
          progress: true,
          startDate: true,
          dueDate: true,
          createdAt: true,
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId: input.tenantId,
          actorUserId: input.actorUserId,
          action: "PROJECT_CREATED",
          targetType: "Project",
          targetId: project.id,
          requestId: input.requestId,
          metadataJson: { projectCode: project.projectCode },
        },
      });

      return project;
    });
  },

  async findProjectById(projectId) {
    const db = getDb();
    return db.project.findUnique({
      where: { id: projectId },
      select: {
        id: true,
        tenantId: true,
        projectCode: true,
        title: true,
        description: true,
        status: true,
        progress: true,
        startDate: true,
        dueDate: true,
        createdAt: true,
        milestones: {
          orderBy: { sortOrder: "asc" },
          select: {
            id: true,
            tenantId: true,
            projectId: true,
            title: true,
            description: true,
            status: true,
            dueDate: true,
            completedAt: true,
            sortOrder: true,
          },
        },
        members: {
          select: {
            userId: true,
            role: true,
          },
        },
      },
    });
  },

  async listProjectsByTenant(tenantId) {
    const db = getDb();
    return db.project.findMany({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        tenantId: true,
        projectCode: true,
        title: true,
        description: true,
        status: true,
        progress: true,
        startDate: true,
        dueDate: true,
        createdAt: true,
      },
    });
  },

  async listProjectsForEmployee(userId, tenantId) {
    const db = getDb();
    return db.project.findMany({
      where: {
        ...(tenantId ? { tenantId } : {}),
        members: { some: { userId } },
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        tenantId: true,
        projectCode: true,
        title: true,
        description: true,
        status: true,
        progress: true,
        startDate: true,
        dueDate: true,
        createdAt: true,
      },
    });
  },

  async isProjectMember(tenantId, projectId, userId) {
    const db = getDb();
    const member = await db.projectMember.findUnique({
      where: {
        tenantId_projectId_userId: { tenantId, projectId, userId },
      },
      select: { id: true },
    });
    return Boolean(member);
  },

  async assignMember(input) {
    const db = getDb();
    await db.$transaction(async (tx) => {
      await tx.projectMember.upsert({
        where: {
          tenantId_projectId_userId: {
            tenantId: input.tenantId,
            projectId: input.projectId,
            userId: input.userId,
          },
        },
        create: {
          tenantId: input.tenantId,
          projectId: input.projectId,
          userId: input.userId,
          role: input.role,
        },
        update: { role: input.role },
      });

      await tx.auditLog.create({
        data: {
          tenantId: input.tenantId,
          actorUserId: input.actorUserId,
          action: "PROJECT_MEMBER_ASSIGNED",
          targetType: "Project",
          targetId: input.projectId,
          requestId: input.requestId,
          metadataJson: { assignedUserId: input.userId, role: input.role },
        },
      });
    });
  },

  async updateProgress(input) {
    const db = getDb();
    return db.$transaction(async (tx) => {
      const updated = await tx.project.update({
        where: { id: input.projectId },
        data: {
          ...(input.progress !== undefined ? { progress: input.progress } : {}),
          ...(input.status !== undefined ? { status: input.status } : {}),
        },
        select: {
          id: true,
          tenantId: true,
          projectCode: true,
          title: true,
          description: true,
          status: true,
          progress: true,
          startDate: true,
          dueDate: true,
          createdAt: true,
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId: input.tenantId,
          actorUserId: input.actorUserId,
          action: "PROJECT_PROGRESS_UPDATED",
          targetType: "Project",
          targetId: input.projectId,
          requestId: input.requestId,
          metadataJson: { progress: input.progress, status: input.status },
        },
      });

      return updated;
    });
  },

  async createMilestone(input) {
    const db = getDb();
    return db.$transaction(async (tx) => {
      const milestone = await tx.milestone.create({
        data: {
          tenantId: input.tenantId,
          projectId: input.projectId,
          title: input.title,
          description: input.description,
          dueDate: input.dueDate,
          sortOrder: input.sortOrder,
        },
        select: {
          id: true,
          tenantId: true,
          projectId: true,
          title: true,
          description: true,
          status: true,
          dueDate: true,
          completedAt: true,
          sortOrder: true,
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId: input.tenantId,
          actorUserId: input.actorUserId,
          action: "MILESTONE_CREATED",
          targetType: "Milestone",
          targetId: milestone.id,
          requestId: input.requestId,
        },
      });

      return milestone;
    });
  },
};

export async function createAdminProject(
  actor: ProjectActor,
  rawInput: unknown,
  requestId: string,
  repo: ProjectRepo = prismaProjectRepo,
): Promise<ProjectRecord> {
  if (actor.globalRole !== "MASTER_ADMIN") {
    throw new ForbiddenError("Only Master Admin can create projects", "FORBIDDEN");
  }
  const input = createProjectSchema.parse(rawInput);
  return repo.createProject({
    tenantId: input.tenantId,
    projectCode: input.projectCode,
    title: input.title,
    description: input.description ?? null,
    startDate: parseDateOrNull(input.startDate),
    dueDate: parseDateOrNull(input.dueDate),
    actorUserId: actor.userId,
    requestId,
  });
}

export async function getAuthorizedProjectDetail(
  actor: ProjectActor,
  projectId: string,
  repo: ProjectRepo = prismaProjectRepo,
): Promise<ProjectDetailRecord> {
  const project = await repo.findProjectById(projectId);
  if (!project) {
    throw new NotFoundError("Project not found", "PROJECT_NOT_FOUND");
  }

  if (actor.globalRole === "MASTER_ADMIN") {
    return project;
  }

  // Enforce tenant boundary first: never leak a project from a different tenant
  if (actor.resolvedTenantId && project.tenantId !== actor.resolvedTenantId) {
    throw new NotFoundError("Project not found", "PROJECT_NOT_FOUND");
  }

  if (actor.globalRole === "EMPLOYEE") {
    const isMember = await repo.isProjectMember(project.tenantId, project.id, actor.userId);
    if (!isMember) {
      throw new NotFoundError("Project not found", "PROJECT_NOT_FOUND");
    }
    return project;
  }

  // Client Primary: must be on their own resolved tenant host
  if (!actor.resolvedTenantId || project.tenantId !== actor.resolvedTenantId) {
    throw new NotFoundError("Project not found", "PROJECT_NOT_FOUND");
  }

  return project;
}

export async function updateAuthorizedProjectProgress(
  actor: ProjectActor,
  projectId: string,
  rawInput: unknown,
  requestId: string,
  repo: ProjectRepo = prismaProjectRepo,
): Promise<ProjectRecord> {
  if (actor.globalRole === "NONE") {
    throw new ForbiddenError("Clients cannot update internal project progress", "FORBIDDEN");
  }

  const project = await getAuthorizedProjectDetail(actor, projectId, repo);
  const input = updateProjectProgressSchema.parse(rawInput);

  return repo.updateProgress({
    tenantId: project.tenantId,
    projectId: project.id,
    progress: input.progress,
    status: input.status,
    actorUserId: actor.userId,
    requestId,
  });
}

export async function addAuthorizedMilestone(
  actor: ProjectActor,
  projectId: string,
  rawInput: unknown,
  requestId: string,
  repo: ProjectRepo = prismaProjectRepo,
): Promise<MilestoneRecord> {
  if (actor.globalRole === "NONE") {
    throw new ForbiddenError("Clients cannot create project milestones", "FORBIDDEN");
  }

  const project = await getAuthorizedProjectDetail(actor, projectId, repo);
  const input = createMilestoneSchema.parse(rawInput);

  return repo.createMilestone({
    tenantId: project.tenantId,
    projectId: project.id,
    title: input.title,
    description: input.description ?? null,
    dueDate: parseDateOrNull(input.dueDate),
    sortOrder: input.sortOrder,
    actorUserId: actor.userId,
    requestId,
  });
}

export async function assignProjectMember(
  actor: ProjectActor,
  projectId: string,
  rawInput: unknown,
  requestId: string,
  repo: ProjectRepo = prismaProjectRepo,
): Promise<void> {
  if (actor.globalRole !== "MASTER_ADMIN") {
    throw new ForbiddenError("Only Master Admin can assign project members", "FORBIDDEN");
  }
  const project = await repo.findProjectById(projectId);
  if (!project) {
    throw new NotFoundError("Project not found", "PROJECT_NOT_FOUND");
  }
  const input = assignProjectMemberSchema.parse(rawInput);
  await repo.assignMember({
    tenantId: project.tenantId,
    projectId: project.id,
    userId: input.userId,
    role: input.role,
    actorUserId: actor.userId,
    requestId,
  });
}
