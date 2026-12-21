import { NextRequest, NextResponse } from "next/server";
import { createRequestId, handleApiError } from "@/lib/errors";
import { listProjectMessages, sendProjectMessage } from "@/modules/chat/service";
import { requireTenantRequestContext } from "@/modules/tenants/request-context";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ projectId: string }> },
) {
  const requestId = createRequestId();

  try {
    const ctx = await requireTenantRequestContext(request);
    const { projectId } = await context.params;
    const data = await listProjectMessages(
      {
        userId: ctx.session.userId,
        tenantId: ctx.tenant.id,
        globalRole: ctx.session.user.globalRole,
      },
      projectId,
    );

    return NextResponse.json(data);
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ projectId: string }> },
) {
  const requestId = createRequestId();

  try {
    const ctx = await requireTenantRequestContext(request);
    const { projectId } = await context.params;
    const body = await request.json();

    const message = await sendProjectMessage(
      {
        userId: ctx.session.userId,
        tenantId: ctx.tenant.id,
        globalRole: ctx.session.user.globalRole,
      },
      projectId,
      body,
      requestId,
    );

    return NextResponse.json({ message }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
