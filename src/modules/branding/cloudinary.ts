import crypto from "node:crypto";
import { BadRequestError } from "@/lib/errors";
import { validateLogoUploadMetadata } from "@/modules/branding/service";

export interface SignedUploadParams {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  publicId: string;
  signature: string;
}

export function signCloudinaryLogoUpload(
  tenantId: string,
  input: { mimeType: string; sizeBytes: number; fileName?: string },
  config: {
    cloudName?: string;
    apiKey?: string;
    apiSecret?: string;
  } = {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  },
): SignedUploadParams {
  validateLogoUploadMetadata(input);

  if (!config.cloudName || !config.apiKey || !config.apiSecret) {
    throw new BadRequestError("Cloudinary is not configured", "CLOUDINARY_NOT_CONFIGURED");
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = `tenants/${tenantId}/branding`;
  const publicId = `${folder}/logo-${crypto.randomUUID()}`;

  // Cloudinary signature: sorted key=value pairs joined by & + apiSecret, SHA-1 hex
  const toSign = `folder=${folder}&public_id=${publicId}&timestamp=${timestamp}${config.apiSecret}`;
  const signature = crypto.createHash("sha1").update(toSign, "utf8").digest("hex");

  return {
    cloudName: config.cloudName,
    apiKey: config.apiKey,
    timestamp,
    folder,
    publicId,
    signature,
  };
}
