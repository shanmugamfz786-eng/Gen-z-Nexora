import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createRequestId, handleApiError } from "@/lib/errors";
import { signCloudinaryLogoUpload } from "@/modules/branding/cloudinary";
import { getTenantBranding } from "@/modules/branding/service";
import { requireMasterAdmin } from "@/modules/tenants/request-context";

const signLogoSchema = z.object({
  mimeType: z.string().trim(),
  sizeBytes: z.number().int().positive(),
  fileName: z.string().trim().max(255).optional(),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ tenantId: string }> },
) {
  const requestId = createRequestId();

  try {
    await requireMasterAdmin(request);
    const { tenantId } = await context.params;
    await getTenantBranding(tenantId);

    const body = signLogoSchema.parse(await request.json());
    const params = signCloudinaryLogoUpload(tenantId, body);
    return NextResponse.json({ upload: params });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
