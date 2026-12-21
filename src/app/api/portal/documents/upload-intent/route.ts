import { NextRequest, NextResponse } from "next/server";
import { createRequestId, handleApiError } from "@/lib/errors";
import { createDocumentUploadIntent } from "@/modules/documents/service";
import { requireTenantRequestContext } from "@/modules/tenants/request-context";

export async function POST(request: NextRequest) {
  const requestId = createRequestId();

  try {
    const ctx = await requireTenantRequestContext(request);
    const body = await request.json();

    const result = await createDocumentUploadIntent(
      {
        userId: ctx.session.userId,
        tenantId: ctx.tenant.id,
        globalRole: ctx.session.user.globalRole,
      },
      body,
      requestId,
    );

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
