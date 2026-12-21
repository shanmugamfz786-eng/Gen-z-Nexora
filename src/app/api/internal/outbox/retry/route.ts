import { NextRequest, NextResponse } from "next/server";
import { createRequestId, handleApiError, UnauthorizedError } from "@/lib/errors";
import {
  retryPendingOutboxEvents,
  verifyOutboxCronSecret,
} from "@/modules/chat/realtime";

async function handleCronRetry(request: NextRequest) {
  const requestId = createRequestId();

  try {
    const authHeader = request.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;

    if (!verifyOutboxCronSecret(authHeader, cronSecret)) {
      throw new UnauthorizedError("Invalid cron authorization", "UNAUTHORIZED");
    }

    const result = await retryPendingOutboxEvents({ limit: 50 });
    return NextResponse.json({ ok: true, requestId, ...result });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function POST(request: NextRequest) {
  return handleCronRetry(request);
}

export async function GET(request: NextRequest) {
  return handleCronRetry(request);
}
