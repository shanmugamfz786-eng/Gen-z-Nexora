import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createRequestId, handleApiError } from "@/lib/errors";
import { createAdminProject } from "@/modules/projects/service";
import { requireMasterAdmin } from "@/modules/tenants/request-context";

export async function GET(request: NextRequest) {
  const requestId = createRequestId();

  try {
    await requireMasterAdmin(request);
    const tenantId = new URL(request.url).searchParams.get("tenantId") || undefined;
    const db = getDb();

    const projects = await db.project.findMany({
      where: tenantId ? { tenantId } : undefined,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        tenantId: true,
        projectCode: true,
        title: true,
        status: true,
        progress: true,
        dueDate: true,
        createdAt: true,
        tenant: { select: { companyName: true, slug: true } },
      },
    });

    return NextResponse.json({ items: projects });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function POST(request: NextRequest) {
  const requestId = createRequestId();

  try {
    const admin = await requireMasterAdmin(request);
    const body = await request.json();
    const project = await createAdminProject(
      { userId: admin.userId, globalRole: "MASTER_ADMIN", resolvedTenantId: null },
      body,
      requestId,
    );
    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
