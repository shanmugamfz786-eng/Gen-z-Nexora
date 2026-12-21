import { NextRequest, NextResponse } from "next/server";
import { createRequestId, handleApiError } from "@/lib/errors";
import { authorizeProjectChatSubscription } from "@/modules/chat/service";
import { requireTenantRequestContext } from "@/modules/tenants/request-context";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ projectId: string }> },
) {
  const requestId = createRequestId();

  try {
    const ctx = await requireTenantRequestContext(request);
    const { projectId } = await context.params;

    const subscription = await authorizeProjectChatSubscription(
      {
        userId: ctx.session.userId,
        tenantId: ctx.tenant.id,
        globalRole: ctx.session.user.globalRole,
      },
      projectId,
    );

    return NextResponse.json({ subscription });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
