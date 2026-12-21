import crypto from "node:crypto";
import { BadRequestError } from "@/lib/errors";

export interface PrivateStorageConfig {
  endpoint: string;
  region: string;
  bucket: string;
  accessKey: string;
  secretKey: string;
}

export function getPrivateStorageConfigFromEnv(): PrivateStorageConfig {
  const endpoint = process.env.PRIVATE_STORAGE_ENDPOINT;
  const region = process.env.PRIVATE_STORAGE_REGION || "auto";
  const bucket = process.env.PRIVATE_STORAGE_BUCKET;
  const accessKey = process.env.PRIVATE_STORAGE_ACCESS_KEY;
  const secretKey = process.env.PRIVATE_STORAGE_SECRET_KEY;

  if (!endpoint || !bucket || !accessKey || !secretKey) {
    throw new BadRequestError("Private object storage is not configured", "STORAGE_NOT_CONFIGURED");
  }

  return { endpoint, region, bucket, accessKey, secretKey };
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return crypto.createHmac("sha256", key).update(data, "utf8").digest();
}

function sha256Hex(data: string): string {
  return crypto.createHash("sha256").update(data, "utf8").digest("hex");
}

function encodeRfc3986(str: string): string {
  return encodeURIComponent(str).replace(
    /[!'()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

/**
 * Generates an AWS Signature V4 presigned URL for S3-compatible private object storage.
 */
export function createPresignedObjectUrl(input: {
  method: "GET" | "PUT";
  objectKey: string;
  expiresInSeconds: number;
  responseContentDisposition?: string;
  config?: PrivateStorageConfig;
  now?: Date;
}): { url: string; expiresAt: Date } {
  const config = input.config ?? getPrivateStorageConfigFromEnv();
  const now = input.now ?? new Date();
  const clampedExpiry = Math.min(Math.max(input.expiresInSeconds, 30), 900);

  const iso = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = iso.slice(0, 8);
  const amzDate = iso;

  const endpointUrl = new URL(config.endpoint);
  const host = endpointUrl.host;
  const encodedKey = input.objectKey
    .split("/")
    .map((seg) => encodeRfc3986(seg))
    .join("/");
  const canonicalUri = `/${encodeRfc3986(config.bucket)}/${encodedKey}`;

  const credentialScope = `${dateStamp}/${config.region}/s3/aws4_request`;
  const queryParams: Record<string, string> = {
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": `${config.accessKey}/${credentialScope}`,
    "X-Amz-Date": amzDate,
    "X-Amz-Expires": String(clampedExpiry),
    "X-Amz-SignedHeaders": "host",
  };

  if (input.method === "GET" && input.responseContentDisposition) {
    queryParams["response-content-disposition"] = input.responseContentDisposition;
  }

  const canonicalQuery = Object.keys(queryParams)
    .sort()
    .map((k) => `${encodeRfc3986(k)}=${encodeRfc3986(queryParams[k]!)}`)
    .join("&");

  const canonicalHeaders = `host:${host}\n`;
  const canonicalRequest = [
    input.method,
    canonicalUri,
    canonicalQuery,
    canonicalHeaders,
    "host",
    "UNSIGNED-PAYLOAD",
  ].join("\n");

  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const kDate = hmacSha256(`AWS4${config.secretKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, config.region);
  const kService = hmacSha256(kRegion, "s3");
  const kSigning = hmacSha256(kService, "aws4_request");
  const signature = crypto
    .createHmac("sha256", kSigning)
    .update(stringToSign, "utf8")
    .digest("hex");

  const finalUrl = `${endpointUrl.origin}${canonicalUri}?${canonicalQuery}&X-Amz-Signature=${signature}`;
  return {
    url: finalUrl,
    expiresAt: new Date(now.getTime() + clampedExpiry * 1000),
  };
}

export function isSignedUrlExpired(signedUrl: string, now: Date = new Date()): boolean {
  const parsed = new URL(signedUrl);
  const amzDate = parsed.searchParams.get("X-Amz-Date");
  const amzExpires = Number(parsed.searchParams.get("X-Amz-Expires"));
  if (!amzDate || !Number.isFinite(amzExpires)) return true;

  const year = Number(amzDate.slice(0, 4));
  const month = Number(amzDate.slice(4, 6)) - 1;
  const day = Number(amzDate.slice(6, 8));
  const hour = Number(amzDate.slice(9, 11));
  const min = Number(amzDate.slice(11, 13));
  const sec = Number(amzDate.slice(13, 15));

  const issuedAtMs = Date.UTC(year, month, day, hour, min, sec);
  return now.getTime() > issuedAtMs + amzExpires * 1000;
}
