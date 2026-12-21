import { NextRequest, NextResponse } from "next/server";
import { createRequestId, handleApiError } from "@/lib/errors";
import { prismaBillingRepo } from "@/modules/billing/service";
import { requireTenantRequestContext } from "@/modules/tenants/request-context";

export async function GET(request: NextRequest) {
  const requestId = createRequestId();

  try {
    const ctx = await requireTenantRequestContext(request);
    const items = await prismaBillingRepo.listInvoicesByTenant(ctx.tenant.id);
    return NextResponse.json({ items });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
