import { NextRequest, NextResponse } from "next/server";
import { createRequestId, handleApiError } from "@/lib/errors";
import { addAuthorizedMilestone } from "@/modules/projects/service";
import { requireMasterAdmin } from "@/modules/tenants/request-context";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ projectId: string }> },
) {
  const requestId = createRequestId();

  try {
    const admin = await requireMasterAdmin(request);
    const { projectId } = await context.params;
    const body = await request.json();
    const milestone = await addAuthorizedMilestone(
      { userId: admin.userId, globalRole: "MASTER_ADMIN", resolvedTenantId: null },
      projectId,
      body,
      requestId,
    );
    return NextResponse.json({ milestone }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
