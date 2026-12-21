import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createRequestId, handleApiError } from "@/lib/errors";
import { prismaOutboxRepo } from "@/modules/chat/realtime";
import { requireMasterAdmin } from "@/modules/tenants/request-context";

export async function GET(request: NextRequest) {
  const requestId = createRequestId();

  try {
    await requireMasterAdmin(request);
    const tenantId = new URL(request.url).searchParams.get("tenantId") || undefined;
    const db = getDb();

    const [summary, failedItems] = await Promise.all([
      prismaOutboxRepo.getSummary(tenantId),
      db.realtimeOutbox.findMany({
        where: {
          status: "FAILED",
          ...(tenantId ? { tenantId } : {}),
        },
        orderBy: { createdAt: "desc" },
        take: 25,
        select: {
          id: true,
          tenantId: true,
          channel: true,
          eventName: true,
          attempts: true,
          lastError: true,
          createdAt: true,
        },
      }),
    ]);

    return NextResponse.json({ summary, failedItems });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
