import { NextRequest, NextResponse } from "next/server";
import { createRequestId, handleApiError } from "@/lib/errors";
import { markUserNotificationRead } from "@/modules/chat/service";
import { requireTenantRequestContext } from "@/modules/tenants/request-context";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ notificationId: string }> },
) {
  const requestId = createRequestId();

  try {
    const ctx = await requireTenantRequestContext(request);
    const { notificationId } = await context.params;
    await markUserNotificationRead(ctx.session.userId, ctx.tenant.id, notificationId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
