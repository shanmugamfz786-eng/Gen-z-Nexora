import { NextRequest, NextResponse } from "next/server";
import { createRequestId, handleApiError } from "@/lib/errors";
import {
  buildTenantCssVariables,
  getTenantBranding,
  updateTenantBranding,
} from "@/modules/branding/service";
import { requireMasterAdmin } from "@/modules/tenants/request-context";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ tenantId: string }> },
) {
  const requestId = createRequestId();

  try {
    await requireMasterAdmin(request);
    const { tenantId } = await context.params;
    const branding = await getTenantBranding(tenantId);
    return NextResponse.json({
      branding,
      cssVariables: buildTenantCssVariables(branding),
    });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ tenantId: string }> },
) {
  const requestId = createRequestId();

  try {
    const admin = await requireMasterAdmin(request);
    const { tenantId } = await context.params;
    const body = await request.json();
    const branding = await updateTenantBranding(tenantId, admin.userId, body, requestId);
    return NextResponse.json({
      branding,
      cssVariables: buildTenantCssVariables(branding),
    });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
