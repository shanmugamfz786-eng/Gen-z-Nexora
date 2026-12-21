import { NextRequest, NextResponse } from "next/server";
import { createRequestId, handleApiError } from "@/lib/errors";
import { reviewTenantProfile } from "@/modules/portal/profile";
import { requireMasterAdmin } from "@/modules/tenants/request-context";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ tenantId: string }> },
) {
  const requestId = createRequestId();

  try {
    const admin = await requireMasterAdmin(request);
    const { tenantId } = await context.params;
    const body = await request.json();
    const profile = await reviewTenantProfile(tenantId, admin.userId, body, requestId);
    return NextResponse.json({ profile });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
