import { NextRequest, NextResponse } from "next/server";
import { createRequestId, handleApiError } from "@/lib/errors";
import { prismaApprovalRepo, submitChangeRequest } from "@/modules/approvals/service";
import { requireTenantRequestContext } from "@/modules/tenants/request-context";

export async function GET(request: NextRequest) {
  const requestId = createRequestId();

  try {
    const ctx = await requireTenantRequestContext(request);
    const items = await prismaApprovalRepo.listChangeRequestsByTenant(ctx.tenant.id);
    return NextResponse.json({ items });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function POST(request: NextRequest) {
  const requestId = createRequestId();

  try {
    const ctx = await requireTenantRequestContext(request);
    const body = await request.json();
    const changeRequest = await submitChangeRequest(
      { userId: ctx.session.userId, tenantId: ctx.tenant.id },
      body,
      requestId,
    );
    return NextResponse.json({ changeRequest }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
