import { NextRequest, NextResponse } from "next/server";
import { createRequestId, handleApiError } from "@/lib/errors";
import { getAuthorizedProjectDetail } from "@/modules/projects/service";
import { requireTenantRequestContext } from "@/modules/tenants/request-context";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ projectId: string }> },
) {
  const requestId = createRequestId();

  try {
    const ctx = await requireTenantRequestContext(request);
    const { projectId } = await context.params;
    const project = await getAuthorizedProjectDetail(
      {
        userId: ctx.session.userId,
        globalRole: ctx.session.user.globalRole,
        resolvedTenantId: ctx.tenant.id,
      },
      projectId,
    );

    return NextResponse.json({ project });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
