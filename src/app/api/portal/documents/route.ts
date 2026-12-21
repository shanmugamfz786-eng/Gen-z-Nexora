import { NextRequest, NextResponse } from "next/server";
import { createRequestId, handleApiError } from "@/lib/errors";
import { prismaDocumentRepo } from "@/modules/documents/service";
import { requireTenantRequestContext } from "@/modules/tenants/request-context";

export async function GET(request: NextRequest) {
  const requestId = createRequestId();

  try {
    const ctx = await requireTenantRequestContext(request);
    const projectId = new URL(request.url).searchParams.get("projectId") || undefined;
    const includeInternal = ctx.session.user.globalRole !== "NONE";

    const items = await prismaDocumentRepo.listForTenant({
      tenantId: ctx.tenant.id,
      projectId,
      includeInternal,
    });

    return NextResponse.json({ items });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
