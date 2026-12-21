import { NextRequest, NextResponse } from "next/server";
import { createRequestId, handleApiError } from "@/lib/errors";
import { prismaApprovalRepo, submitDeliverableForApproval } from "@/modules/approvals/service";
import { requireTenantRequestContext } from "@/modules/tenants/request-context";

export async function GET(request: NextRequest) {
  const requestId = createRequestId();

  try {
    const ctx = await requireTenantRequestContext(request);
    const items = await prismaApprovalRepo.listApprovalsByTenant(ctx.tenant.id);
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
    const approval = await submitDeliverableForApproval(
      {
        userId: ctx.session.userId,
        tenantId: ctx.tenant.id,
        globalRole: ctx.session.user.globalRole,
      },
      body,
      requestId,
    );
    return NextResponse.json({ approval }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
