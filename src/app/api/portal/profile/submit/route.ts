import { NextRequest, NextResponse } from "next/server";
import { createRequestId, handleApiError } from "@/lib/errors";
import { submitTenantProfile } from "@/modules/portal/profile";
import { requireTenantRequestContext } from "@/modules/tenants/request-context";

export async function POST(request: NextRequest) {
  const requestId = createRequestId();

  try {
    const ctx = await requireTenantRequestContext(request);
    const body = await request.json();
    const profile = await submitTenantProfile(ctx.tenant.id, ctx.session.userId, body, requestId);
    return NextResponse.json({ profile });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
