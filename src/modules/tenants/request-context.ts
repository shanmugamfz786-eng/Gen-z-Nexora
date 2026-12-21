import type { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { ForbiddenError } from "@/lib/errors";
import {
  authenticateRawToken,
  authorizeTenantAccess,
  SESSION_COOKIE_NAME,
  type ActiveSession,
  type TenantAuthorizationContext,
} from "@/modules/auth/session";
import { resolveHostContext, type PortalHostContext } from "@/modules/tenants/resolver";

export async function getRequestHostContext(
  request: NextRequest,
  options: { allowPendingInvitation?: boolean } = {},
): Promise<PortalHostContext> {
  const env = getEnv();
  const host = request.headers.get("host");
  return resolveHostContext(host, env.APP_BASE_DOMAIN, options);
}

export async function requireRequestSession(request: NextRequest): Promise<ActiveSession> {
  const rawToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  return authenticateRawToken(rawToken);
}

export async function requireMasterAdmin(request: NextRequest): Promise<ActiveSession> {
  const hostContext = await getRequestHostContext(request);
  if (hostContext.kind !== "admin_portal") {
    throw new ForbiddenError("Admin routes are only accessible on the company portal host", "ADMIN_HOST_REQUIRED");
  }
  const session = await requireRequestSession(request);
  if (session.user.globalRole !== "MASTER_ADMIN") {
    throw new ForbiddenError("Master Admin access required", "FORBIDDEN");
  }
  return session;
}

export async function requireTenantRequestContext(
  request: NextRequest,
): Promise<TenantAuthorizationContext> {
  const hostContext = await getRequestHostContext(request);
  if (hostContext.kind !== "tenant") {
    throw new Error("Tenant context is required for this route");
  }
  const session = await requireRequestSession(request);
  return authorizeTenantAccess(session, hostContext.tenant);
}
