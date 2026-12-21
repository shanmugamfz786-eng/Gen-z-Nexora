import { NextRequest, NextResponse } from "next/server";
import { authenticator } from "otplib";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { createRequestId, ForbiddenError, handleApiError, UnauthorizedError } from "@/lib/errors";
import { recordAuditEvent } from "@/modules/audit/service";
import { decryptSecret, verifyPassword } from "@/modules/auth/crypto";
import { buildSessionCookieOptions, issueSession } from "@/modules/auth/session";
import { getRequestHostContext } from "@/modules/tenants/request-context";

const loginSchema = z.object({
  email: z.string().trim().email().max(255),
  password: z.string().min(1).max(256),
  totpCode: z.string().trim().length(6).optional(),
});

export async function POST(request: NextRequest) {
  const requestId = createRequestId();

  try {
    const env = getEnv();
    const hostContext = await getRequestHostContext(request);
    const body = loginSchema.parse(await request.json());
    const email = body.email.toLowerCase();

    const db = getDb();
    const user = await db.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        passwordHash: true,
        globalRole: true,
        status: true,
        mfaEnabled: true,
        mfaSecretEncrypted: true,
      },
    });

    if (!user || !user.passwordHash || user.status !== "ACTIVE") {
      throw new UnauthorizedError("Invalid email or password", "INVALID_CREDENTIALS");
    }

    const passwordValid = await verifyPassword(body.password, user.passwordHash);
    if (!passwordValid) {
      await recordAuditEvent({
        tenantId: hostContext.kind === "tenant" ? hostContext.tenant.id : null,
        actorUserId: user.id,
        action: "USER_LOGIN_FAILED",
        targetType: "User",
        targetId: user.id,
        requestId,
        metadata: { reason: "invalid_password" },
      });
      throw new UnauthorizedError("Invalid email or password", "INVALID_CREDENTIALS");
    }

    // If logging in on a tenant subdomain, verify active membership (or Master Admin)
    if (hostContext.kind === "tenant" && user.globalRole !== "MASTER_ADMIN") {
      const membership = await db.tenantMember.findUnique({
        where: {
          tenantId_userId: {
            tenantId: hostContext.tenant.id,
            userId: user.id,
          },
        },
        select: { id: true, status: true },
      });

      if (!membership || membership.status !== "ACTIVE") {
        throw new UnauthorizedError("Invalid email or password", "INVALID_CREDENTIALS");
      }
    }

    let mfaVerified = false;
    if (user.globalRole === "MASTER_ADMIN") {
      if (hostContext.kind !== "admin_portal") {
        throw new ForbiddenError("Master Admin must sign in from the company portal", "ADMIN_HOST_REQUIRED");
      }
      if (!user.mfaEnabled || !user.mfaSecretEncrypted) {
        throw new ForbiddenError("MFA enrollment is required for Master Admin", "MFA_REQUIRED");
      }
      if (!body.totpCode) {
        throw new UnauthorizedError("MFA code is required", "MFA_CODE_REQUIRED");
      }
      const totpSecret = decryptSecret(user.mfaSecretEncrypted, env.AUTH_SECRET);
      const isTotpValid = authenticator.verify({ token: body.totpCode, secret: totpSecret });
      if (!isTotpValid) {
        throw new UnauthorizedError("Invalid MFA code", "INVALID_MFA_CODE");
      }
      mfaVerified = true;
    }

    const ipAddress = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    const userAgent = request.headers.get("user-agent")?.slice(0, 512);

    const issued = await issueSession(user.id, {
      mfaVerified,
      ipAddress,
      userAgent,
    });

    await db.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    await recordAuditEvent({
      tenantId: hostContext.kind === "tenant" ? hostContext.tenant.id : null,
      actorUserId: user.id,
      action: "USER_LOGIN_SUCCEEDED",
      targetType: "Session",
      targetId: issued.sessionId,
      requestId,
    });

    const response = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        globalRole: user.globalRole,
      },
      workspace:
        hostContext.kind === "tenant"
          ? { kind: "tenant", slug: hostContext.tenant.slug, companyName: hostContext.tenant.companyName }
          : { kind: "admin_portal" },
    });

    const cookieOpts = buildSessionCookieOptions(issued.expiresAt, env.NODE_ENV === "production");
    response.cookies.set(cookieOpts.name, issued.rawToken, cookieOpts);
    return response;
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
