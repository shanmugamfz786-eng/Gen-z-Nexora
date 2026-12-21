import { NextRequest, NextResponse } from "next/server";
import { createRequestId, handleApiError } from "@/lib/errors";
import { getAuthorizedDocumentDownloadUrl } from "@/modules/documents/service";
import { requireTenantRequestContext } from "@/modules/tenants/request-context";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ documentId: string }> },
) {
  const requestId = createRequestId();

  try {
    const ctx = await requireTenantRequestContext(request);
    const { documentId } = await context.params;

    const result = await getAuthorizedDocumentDownloadUrl(
      {
        userId: ctx.session.userId,
        tenantId: ctx.tenant.id,
        globalRole: ctx.session.user.globalRole,
      },
      documentId,
      requestId,
    );

    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
