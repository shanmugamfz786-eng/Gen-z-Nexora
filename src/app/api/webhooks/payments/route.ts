import { NextRequest, NextResponse } from "next/server";
import { createRequestId, handleApiError } from "@/lib/errors";
import { processVerifiedPaymentWebhook } from "@/modules/billing/service";

export async function POST(request: NextRequest) {
  const requestId = createRequestId();

  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-webhook-signature");
    const secret = process.env.PAYMENT_WEBHOOK_SECRET;

    const result = await processVerifiedPaymentWebhook(rawBody, signature, secret, requestId);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
