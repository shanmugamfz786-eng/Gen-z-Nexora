import { NextRequest, NextResponse } from "next/server";
import { createRequestId, handleApiError, NotFoundError } from "@/lib/errors";
import { generateContractPdfBuffer, prismaContractRepo } from "@/modules/contracts/service";
import { requireTenantRequestContext } from "@/modules/tenants/request-context";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ contractId: string }> },
) {
  const requestId = createRequestId();

  try {
    const ctx = await requireTenantRequestContext(request);
    const { contractId } = await context.params;
    const contract = await prismaContractRepo.findById(contractId);

    if (!contract || contract.tenantId !== ctx.tenant.id) {
      throw new NotFoundError("Contract not found", "CONTRACT_NOT_FOUND");
    }

    const latestVersion = contract.versions[contract.versions.length - 1];
    if (!latestVersion) {
      throw new NotFoundError("Contract version not found", "CONTRACT_VERSION_NOT_FOUND");
    }

    const pdf = generateContractPdfBuffer({
      contractNumber: contract.contractNumber,
      title: contract.title,
      versionNumber: latestVersion.versionNumber,
      contentHash: latestVersion.contentHash,
      bodyText: latestVersion.bodyText,
    });

    return new NextResponse(new Uint8Array(pdf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${contract.contractNumber}-v${latestVersion.versionNumber}.pdf"`,
      },
    });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
