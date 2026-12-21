import { NextRequest, NextResponse } from "next/server";
import { getEnv } from "@/lib/env";
import { createRequestId, handleApiError } from "@/lib/errors";
import { recordAuditEvent } from "@/modules/audit/service";
import {
  authenticateRawToken,
  prismaAuthRepo,
  SESSION_COOKIE_NAME,
} from "@/modules/auth/session";

export async function POST(request: NextRequest) {
  const requestId = createRequestId();

  try {
    const env = getEnv();
    const rawToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;

    if (rawToken) {
      try {
        const session = await authenticateRawToken(rawToken);
        await prismaAuthRepo.revokeSessionById(session.id);
        await recordAuditEvent({
          actorUserId: session.userId,
          action: "USER_LOGOUT",
          targetType: "Session",
          targetId: session.id,
          requestId,
        });
      } catch {
        // Clear cookie even if session was already expired/revoked
      }
    }

    const response = NextResponse.json({ ok: true });
    response.cookies.set(SESSION_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });
    return response;
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
