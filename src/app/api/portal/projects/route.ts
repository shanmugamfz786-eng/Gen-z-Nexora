import { NextRequest, NextResponse } from "next/server";
import { createRequestId, handleApiError } from "@/lib/errors";
import { prismaProjectRepo } from "@/modules/projects/service";
import { requireTenantRequestContext } from "@/modules/tenants/request-context";

export async function GET(request: NextRequest) {
  const requestId = createRequestId();

  try {
    const ctx = await requireTenantRequestContext(request);
    const items =
      ctx.session.user.globalRole === "EMPLOYEE"
        ? await prismaProjectRepo.listProjectsForEmployee(ctx.session.userId, ctx.tenant.id)
        : await prismaProjectRepo.listProjectsByTenant(ctx.tenant.id);

    return NextResponse.json({ items });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
