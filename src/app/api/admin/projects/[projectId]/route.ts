import { NextRequest, NextResponse } from "next/server";
import { createRequestId, handleApiError } from "@/lib/errors";
import {
  getAuthorizedProjectDetail,
  updateAuthorizedProjectProgress,
} from "@/modules/projects/service";
import { requireMasterAdmin } from "@/modules/tenants/request-context";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ projectId: string }> },
) {
  const requestId = createRequestId();

  try {
    const admin = await requireMasterAdmin(request);
    const { projectId } = await context.params;
    const project = await getAuthorizedProjectDetail(
      { userId: admin.userId, globalRole: "MASTER_ADMIN", resolvedTenantId: null },
      projectId,
    );
    return NextResponse.json({ project });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ projectId: string }> },
) {
  const requestId = createRequestId();

  try {
    const admin = await requireMasterAdmin(request);
    const { projectId } = await context.params;
    const body = await request.json();
    const project = await updateAuthorizedProjectProgress(
      { userId: admin.userId, globalRole: "MASTER_ADMIN", resolvedTenantId: null },
      projectId,
      body,
      requestId,
    );
    return NextResponse.json({ project });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
