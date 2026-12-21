import { NextRequest, NextResponse } from "next/server";
import { createRequestId, handleApiError } from "@/lib/errors";
import { createAdminInvoice } from "@/modules/billing/service";
import { requireMasterAdmin } from "@/modules/tenants/request-context";

export async function POST(request: NextRequest) {
  const requestId = createRequestId();

  try {
    const admin = await requireMasterAdmin(request);
    const body = await request.json();
    const invoice = await createAdminInvoice(admin.userId, body, requestId);
    return NextResponse.json({ invoice }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
