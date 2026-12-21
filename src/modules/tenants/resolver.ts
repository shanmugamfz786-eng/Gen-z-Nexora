import type { TenantStatus } from "@prisma/client";
import { getDb } from "@/lib/db";
import { ForbiddenError, NotFoundError } from "@/lib/errors";
import { parseTenantHost } from "@/modules/tenants/slug";

export interface ResolvedTenant {
  id: string;
  slug: string;
  companyName: string;
  status: TenantStatus;
}

export interface TenantLookupRepo {
  findBySlug(slug: string): Promise<ResolvedTenant | null>;
}

const prismaTenantRepo: TenantLookupRepo = {
  async findBySlug(slug: string): Promise<ResolvedTenant | null> {
    const db = getDb();
    return db.tenant.findUnique({
      where: { slug },
      select: {
        id: true,
        slug: true,
        companyName: true,
        status: true,
      },
    });
  },
};

export interface ResolveTenantOptions {
  allowPendingInvitation?: boolean;
  repo?: TenantLookupRepo;
}

export type PortalHostContext =
  | { kind: "admin_portal" }
  | { kind: "tenant"; tenant: ResolvedTenant };

/**
 * Resolves either the central admin portal or a validated active tenant
 * from the server-observed Host header. Never trusts client-supplied tenant IDs.
 */
export async function resolveHostContext(
  rawHost: string | null | undefined,
  appBaseDomain: string,
  options: ResolveTenantOptions = {},
): Promise<PortalHostContext> {
  const parsed = parseTenantHost(rawHost, appBaseDomain);

  if (parsed.kind === "invalid_host" || parsed.kind === "reserved") {
    throw new NotFoundError("Workspace not found", "WORKSPACE_NOT_FOUND");
  }

  if (parsed.kind === "admin_portal") {
    return { kind: "admin_portal" };
  }

  const repo = options.repo ?? prismaTenantRepo;
  const tenant = await repo.findBySlug(parsed.slug);

  if (!tenant) {
    throw new NotFoundError("Workspace not found", "WORKSPACE_NOT_FOUND");
  }

  if (tenant.status === "SUSPENDED" || tenant.status === "ARCHIVED") {
    throw new ForbiddenError("This workspace is currently unavailable", "TENANT_SUSPENDED");
  }

  if (tenant.status === "PENDING_INVITATION" && !options.allowPendingInvitation) {
    throw new ForbiddenError("Workspace activation is pending", "TENANT_PENDING");
  }

  return { kind: "tenant", tenant };
}
