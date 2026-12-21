import { NextRequest, NextResponse } from "next/server";
import { createRequestId, handleApiError } from "@/lib/errors";
import { getTenantProfile, saveProfileDraft } from "@/modules/portal/profile";
import { requireTenantRequestContext } from "@/modules/tenants/request-context";

export async function GET(request: NextRequest) {
  const requestId = createRequestId();

  try {
    const ctx = await requireTenantRequestContext(request);
    const profile = await getTenantProfile(ctx.tenant.id);
    return NextResponse.json({
      tenant: {
        id: ctx.tenant.id,
        slug: ctx.tenant.slug,
        companyName: ctx.tenant.companyName,
      },
      profile,
    });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function PATCH(request: NextRequest) {
  const requestId = createRequestId();

  try {
    const ctx = await requireTenantRequestContext(request);
    const body = await request.json();
    const profile = await saveProfileDraft(ctx.tenant.id, ctx.session.userId, body, requestId);
    return NextResponse.json({ profile });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
