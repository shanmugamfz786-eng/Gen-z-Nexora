import { NextRequest, NextResponse } from "next/server";
import { createRequestId, handleApiError } from "@/lib/errors";
import { requireTenantRequestContext } from "@/modules/tenants/request-context";

export async function GET(request: NextRequest) {
  const requestId = createRequestId();

  try {
    const ctx = await requireTenantRequestContext(request);
    return NextResponse.json({
      user: {
        id: ctx.session.user.id,
        email: ctx.session.user.email,
        name: ctx.session.user.name,
        accessType: ctx.accessType,
      },
      tenant: {
        id: ctx.tenant.id,
        slug: ctx.tenant.slug,
        companyName: ctx.tenant.companyName,
      },
    });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
