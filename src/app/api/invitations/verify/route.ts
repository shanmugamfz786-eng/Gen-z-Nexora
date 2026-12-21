import { NextRequest, NextResponse } from "next/server";
import { BadRequestError, createRequestId, handleApiError } from "@/lib/errors";
import { verifyInvitation } from "@/modules/invitations/service";
import { getRequestHostContext } from "@/modules/tenants/request-context";

export async function GET(request: NextRequest) {
  const requestId = createRequestId();

  try {
    const hostContext = await getRequestHostContext(request, { allowPendingInvitation: true });
    if (hostContext.kind !== "tenant") {
      throw new BadRequestError("Invitation must be opened on your client workspace subdomain");
    }

    const token = new URL(request.url).searchParams.get("token") ?? "";
    const details = await verifyInvitation(token, hostContext.tenant.id);

    return NextResponse.json({
      invitation: details,
      tenant: {
        slug: hostContext.tenant.slug,
        companyName: hostContext.tenant.companyName,
      },
    });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
