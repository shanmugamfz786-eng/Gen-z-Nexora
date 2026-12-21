import type { Prisma, TenantStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { createRequestId, handleApiError } from "@/lib/errors";
import { createClientSchema, provisionClient } from "@/modules/admin/provisioning";
import { requireMasterAdmin } from "@/modules/tenants/request-context";

const listQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  status: z
    .enum(["PENDING_INVITATION", "ACTIVE", "SUSPENDED", "ARCHIVED"])
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export async function GET(request: NextRequest) {
  const requestId = createRequestId();

  try {
    await requireMasterAdmin(request);
    const url = new URL(request.url);
    const query = listQuerySchema.parse({
      search: url.searchParams.get("search") || undefined,
      status: url.searchParams.get("status") || undefined,
      page: url.searchParams.get("page") || 1,
      pageSize: url.searchParams.get("pageSize") || 20,
    });

    const where: Prisma.TenantWhereInput = {};
    if (query.status) {
      where.status = query.status as TenantStatus;
    }
    if (query.search) {
      where.OR = [
        { companyName: { contains: query.search } },
        { contactPerson: { contains: query.search } },
        { email: { contains: query.search } },
        { slug: { contains: query.search } },
      ];
    }

    const db = getDb();
    const [total, items] = await Promise.all([
      db.tenant.count({ where }),
      db.tenant.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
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
          invitations: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: {
              id: true,
              deliveryStatus: true,
              expiresAt: true,
              consumedAt: true,
              revokedAt: true,
            },
          },
        },
      }),
    ]);

    return NextResponse.json({
      items,
      pagination: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
      },
    });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function POST(request: NextRequest) {
  const requestId = createRequestId();

  try {
    const admin = await requireMasterAdmin(request);
    const body = createClientSchema.parse(await request.json());

    const result = await provisionClient(body, {
      actorUserId: admin.userId,
      requestId,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
