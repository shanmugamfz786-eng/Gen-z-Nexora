import { NextRequest, NextResponse } from "next/server";
import { createRequestId, handleApiError } from "@/lib/errors";
import { buildTenantCssVariables, getTenantBranding } from "@/modules/branding/service";
import { requireTenantRequestContext } from "@/modules/tenants/request-context";

export async function GET(request: NextRequest) {
  const requestId = createRequestId();

  try {
    const ctx = await requireTenantRequestContext(request);
    const branding = await getTenantBranding(ctx.tenant.id);
    return NextResponse.json({
      branding,
      cssVariables: buildTenantCssVariables(branding),
    });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
