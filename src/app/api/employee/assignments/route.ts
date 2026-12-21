import { NextRequest, NextResponse } from "next/server";
import { createRequestId, ForbiddenError, handleApiError } from "@/lib/errors";
import { prismaProjectRepo } from "@/modules/projects/service";
import { getRequestHostContext, requireRequestSession } from "@/modules/tenants/request-context";

export async function GET(request: NextRequest) {
  const requestId = createRequestId();

  try {
    const hostContext = await getRequestHostContext(request);
    const session = await requireRequestSession(request);
    if (session.user.globalRole !== "EMPLOYEE" && session.user.globalRole !== "MASTER_ADMIN") {
      throw new ForbiddenError("Employee access required", "FORBIDDEN");
    }

    const tenantId = hostContext.kind === "tenant" ? hostContext.tenant.id : null;
    const items = await prismaProjectRepo.listProjectsForEmployee(session.userId, tenantId);
    return NextResponse.json({ items });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
