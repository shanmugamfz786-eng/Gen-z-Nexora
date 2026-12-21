import { NextRequest, NextResponse } from "next/server";
import { getEnv } from "@/lib/env";
import { BadRequestError, createRequestId, handleApiError } from "@/lib/errors";
import { buildSessionCookieOptions, issueSession } from "@/modules/auth/session";
import { acceptInvitation } from "@/modules/invitations/service";
import { getRequestHostContext } from "@/modules/tenants/request-context";

export async function POST(request: NextRequest) {
  const requestId = createRequestId();

  try {
    const env = getEnv();
    const hostContext = await getRequestHostContext(request, { allowPendingInvitation: true });
    if (hostContext.kind !== "tenant") {
      throw new BadRequestError("Invitation must be accepted on your client workspace subdomain");
    }

    const body = (await request.json()) as { token?: string; password?: string };
    const accepted = await acceptInvitation(
      {
        token: body.token ?? "",
        password: body.password ?? "",
      },
      {
        tenantId: hostContext.tenant.id,
        requestId,
      },
    );

    const ipAddress = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    const userAgent = request.headers.get("user-agent")?.slice(0, 512);
    const issued = await issueSession(accepted.userId, {
      mfaVerified: false,
      ipAddress,
      userAgent,
    });

    const response = NextResponse.json({
      ok: true,
      tenant: {
        id: hostContext.tenant.id,
        slug: hostContext.tenant.slug,
        companyName: hostContext.tenant.companyName,
      },
    });

    const cookieOpts = buildSessionCookieOptions(issued.expiresAt, env.NODE_ENV === "production");
    response.cookies.set(cookieOpts.name, issued.rawToken, cookieOpts);
    return response;
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
