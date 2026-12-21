import { NextRequest, NextResponse } from "next/server";
import { createRequestId, handleApiError } from "@/lib/errors";
import { decideApproval } from "@/modules/approvals/service";
import { requireTenantRequestContext } from "@/modules/tenants/request-context";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ approvalId: string }> },
) {
  const requestId = createRequestId();

  try {
    const ctx = await requireTenantRequestContext(request);
    const { approvalId } = await context.params;
    const body = await request.json();

    const approval = await decideApproval(
      {
        userId: ctx.session.userId,
        tenantId: ctx.tenant.id,
        globalRole: ctx.session.user.globalRole,
      },
      approvalId,
      body,
      requestId,
    );

    return NextResponse.json({ approval });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
