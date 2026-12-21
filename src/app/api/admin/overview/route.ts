import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createRequestId, handleApiError } from "@/lib/errors";
import { requireMasterAdmin } from "@/modules/tenants/request-context";

export async function GET(request: NextRequest) {
  const requestId = createRequestId();

  try {
    await requireMasterAdmin(request);
    const db = getDb();

    const [totalClients, activeClients, pendingInvitations, recentActivity] = await Promise.all([
      db.tenant.count(),
      db.tenant.count({ where: { status: "ACTIVE" } }),
      db.tenant.count({ where: { status: "PENDING_INVITATION" } }),
      db.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          action: true,
          targetType: true,
          targetId: true,
          tenantId: true,
          createdAt: true,
        },
      }),
    ]);

    return NextResponse.json({
      summary: {
        totalClients,
        activeClients,
        pendingInvitations,
        activeProjects: 0,
        pendingApprovals: 0,
      },
      recentActivity,
    });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
