import { NextRequest, NextResponse } from "next/server";
import { createRequestId, handleApiError } from "@/lib/errors";
import { createContract } from "@/modules/contracts/service";
import { requireMasterAdmin } from "@/modules/tenants/request-context";

export async function POST(request: NextRequest) {
  const requestId = createRequestId();

  try {
    const admin = await requireMasterAdmin(request);
    const body = await request.json();
    const contract = await createContract(admin.userId, body, requestId);
    return NextResponse.json({ contract }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
