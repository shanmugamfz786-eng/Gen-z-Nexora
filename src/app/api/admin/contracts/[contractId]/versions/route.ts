import { NextRequest, NextResponse } from "next/server";
import { createRequestId, handleApiError } from "@/lib/errors";
import { addContractVersion } from "@/modules/contracts/service";
import { requireMasterAdmin } from "@/modules/tenants/request-context";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ contractId: string }> },
) {
  const requestId = createRequestId();

  try {
    const admin = await requireMasterAdmin(request);
    const { contractId } = await context.params;
    const body = await request.json();
    const version = await addContractVersion(admin.userId, contractId, body, requestId);
    return NextResponse.json({ version }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
