import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createRequestId, handleApiError, NotFoundError } from "@/lib/errors";
import { requireMasterAdmin } from "@/modules/tenants/request-context";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ tenantId: string }> },
) {
  const requestId = createRequestId();

  try {
    await requireMasterAdmin(request);
    const { tenantId } = await context.params;
    const db = getDb();

    const tenant = await db.tenant.findUnique({
      where: { id: tenantId },
      select: {
        id: true,
        companyName: true,
        slug: true,
        contactPerson: true,
        email: true,
        phone: true,
        status: true,
        profileStatus: true,
        createdAt: true,
        updatedAt: true,
        invitations: {
          orderBy: { createdAt: "desc" },
          take: 5,
          select: {
            id: true,
            deliveryStatus: true,
            deliveryError: true,
            expiresAt: true,
            consumedAt: true,
            revokedAt: true,
            sentAt: true,
            createdAt: true,
          },
        },
      },
    });

    if (!tenant) {
      throw new NotFoundError("Client not found", "TENANT_NOT_FOUND");
    }

    return NextResponse.json({ tenant });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
