import { NextRequest, NextResponse } from "next/server";
import { createRequestId, handleApiError } from "@/lib/errors";
import { revokeClientInvitation } from "@/modules/admin/provisioning";
import { requireMasterAdmin } from "@/modules/tenants/request-context";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ tenantId: string }> },
) {
  const requestId = createRequestId();

  try {
    const admin = await requireMasterAdmin(request);
    const { tenantId } = await context.params;
    const result = await revokeClientInvitation(tenantId, {
      actorUserId: admin.userId,
      requestId,
    });

    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
