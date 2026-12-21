import { NextRequest, NextResponse } from "next/server";
import { createRequestId, handleApiError } from "@/lib/errors";
import { getUserNotifications } from "@/modules/chat/service";
import { requireTenantRequestContext } from "@/modules/tenants/request-context";

export async function GET(request: NextRequest) {
  const requestId = createRequestId();

  try {
    const ctx = await requireTenantRequestContext(request);
    const items = await getUserNotifications(ctx.session.userId, ctx.tenant.id);
    return NextResponse.json({ items });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
