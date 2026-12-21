import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createRequestId, handleApiError } from "@/lib/errors";
import { recordAuditEvent } from "@/modules/audit/service";
import { requeueFailedOutboxEvents } from "@/modules/chat/realtime";
import { requireMasterAdmin } from "@/modules/tenants/request-context";

const requeueSchema = z.object({
  tenantId: z.string().uuid().optional(),
});

export async function POST(request: NextRequest) {
  const requestId = createRequestId();

  try {
    const admin = await requireMasterAdmin(request);
    const rawBody = await request.json().catch(() => ({}));
    const body = requeueSchema.parse(rawBody);

    const result = await requeueFailedOutboxEvents({ tenantId: body.tenantId });

    await recordAuditEvent({
      tenantId: body.tenantId ?? null,
      actorUserId: admin.userId,
      action: "OUTBOX_EVENTS_REQUEUED",
      targetType: "RealtimeOutbox",
      requestId,
      metadata: { requeuedCount: result.requeuedCount },
    });

    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
