import { NextRequest, NextResponse } from "next/server";
import { createRequestId, ForbiddenError, handleApiError } from "@/lib/errors";
import { updateAuthorizedProjectProgress } from "@/modules/projects/service";
import { getRequestHostContext, requireRequestSession } from "@/modules/tenants/request-context";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ projectId: string }> },
) {
  const requestId = createRequestId();

  try {
    const hostContext = await getRequestHostContext(request);
    const session = await requireRequestSession(request);
    if (session.user.globalRole === "NONE") {
      throw new ForbiddenError("Only assigned staff can update project progress", "FORBIDDEN");
    }

    const { projectId } = await context.params;
    const body = await request.json();
    const project = await updateAuthorizedProjectProgress(
      {
        userId: session.userId,
        globalRole: session.user.globalRole,
        resolvedTenantId: hostContext.kind === "tenant" ? hostContext.tenant.id : null,
      },
      projectId,
      body,
      requestId,
    );

    return NextResponse.json({ project });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
