import { NextRequest, NextResponse } from "next/server";
import { createRequestId, handleApiError } from "@/lib/errors";
import { assignProjectMember } from "@/modules/projects/service";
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
    await assignProjectMember(
      { userId: admin.userId, globalRole: "MASTER_ADMIN", resolvedTenantId: null },
      projectId,
      body,
      requestId,
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
