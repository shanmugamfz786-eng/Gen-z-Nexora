import { z } from "zod";
import { getDb } from "@/lib/db";
import { BadRequestError, NotFoundError } from "@/lib/errors";

export const DEFAULT_BRANDING = {
  primaryColor: "#4935E8",
  secondaryColor: "#111116",
  accentColor: "#315BFF",
} as const;

export const ALLOWED_LOGO_MIME_TYPES = new Set<string>([
  "image/png",
  "image/jpeg",
  "image/webp",
]);

export const MAX_LOGO_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

export const hexColorSchema = z
  .string()
  .trim()
  .regex(HEX_COLOR_REGEX, "Color must be a valid 6-digit hex code (e.g. #4935E8)")
  .transform((v) => v.toUpperCase());

export const updateBrandingSchema = z.object({
  displayName: z.string().trim().min(2).max(255).optional().nullable().or(z.literal("")),
  primaryColor: hexColorSchema,
  secondaryColor: hexColorSchema,
  accentColor: hexColorSchema,
  logoObjectKey: z.string().trim().max(512).optional().nullable(),
  logoUrl: z.string().trim().url().max(1024).optional().nullable().or(z.literal("")),
  logoMimeType: z.string().trim().max(64).optional().nullable(),
  logoSizeBytes: z.number().int().positive().max(MAX_LOGO_SIZE_BYTES).optional().nullable(),
});

export interface TenantBrandingData {
  tenantId: string;
  displayName: string;
  logoObjectKey: string | null;
  logoUrl: string | null;
  logoMimeType: string | null;
  logoSizeBytes: number | null;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  onPrimaryColor: string;
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHexRgb(hex).map((c) => {
    const srgb = c / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Returns #FFFFFF or #111116 whichever achieves higher WCAG contrast on the given background.
 */
export function getAccessibleTextColor(bgHex: string): "#FFFFFF" | "#111116" {
  const whiteRatio = getContrastRatio(bgHex, "#FFFFFF");
  const inkRatio = getContrastRatio(bgHex, "#111116");
  return whiteRatio >= inkRatio ? "#FFFFFF" : "#111116";
}

/**
 * Verifies actual file magic bytes match the declared safe image MIME type.
 * Prevents disguised HTML/JS/SVG/executable payloads.
 */
export function verifyImageMagicBytes(bytes: Uint8Array, mimeType: string): boolean {
  if (bytes.length < 12) return false;

  if (mimeType === "image/png") {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }

  if (mimeType === "image/jpeg") {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }

  if (mimeType === "image/webp") {
    const riff =
      bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46;
    const webp =
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
    return riff && webp;
  }

  return false;
}

export function validateLogoUploadMetadata(input: {
  mimeType: string;
  sizeBytes: number;
  fileName?: string;
}): void {
  if (!ALLOWED_LOGO_MIME_TYPES.has(input.mimeType)) {
    throw new BadRequestError(
      "Only PNG, JPEG, and WebP logos are allowed",
      "UNSUPPORTED_LOGO_TYPE",
    );
  }
  if (!Number.isFinite(input.sizeBytes) || input.sizeBytes <= 0 || input.sizeBytes > MAX_LOGO_SIZE_BYTES) {
    throw new BadRequestError("Logo size must be between 1 byte and 2 MB", "INVALID_LOGO_SIZE");
  }
  if (input.fileName && (input.fileName.includes("..") || /[/\\]/.test(input.fileName))) {
    throw new BadRequestError("Invalid filename", "INVALID_FILENAME");
  }
}

export function validateBrandingAccessibility(primaryColor: string, accentColor: string): void {
  const primaryOnWhite = getContrastRatio(primaryColor, "#FFFFFF");
  if (primaryOnWhite < 3.0) {
    throw new BadRequestError(
      "Primary color must have at least 3.0:1 contrast against white surfaces",
      "LOW_CONTRAST_COLOR",
    );
  }

  const accentOnWhite = getContrastRatio(accentColor, "#FFFFFF");
  if (accentOnWhite < 3.0) {
    throw new BadRequestError(
      "Accent color must have at least 3.0:1 contrast against white surfaces",
      "LOW_CONTRAST_COLOR",
    );
  }
}

export interface BrandingRepo {
  getByTenantId(tenantId: string): Promise<TenantBrandingData | null>;
  upsertBranding(input: {
    tenantId: string;
    actorUserId: string;
    requestId: string;
    displayName: string | null;
    primaryColor: string;
    secondaryColor: string;
    accentColor: string;
    logoObjectKey: string | null;
    logoUrl: string | null;
    logoMimeType: string | null;
    logoSizeBytes: number | null;
  }): Promise<TenantBrandingData>;
}

export const prismaBrandingRepo: BrandingRepo = {
  async getByTenantId(tenantId) {
    const db = getDb();
    const tenant = await db.tenant.findUnique({
      where: { id: tenantId },
      select: {
        id: true,
        companyName: true,
        branding: true,
      },
    });
    if (!tenant) return null;

    const b = tenant.branding;
    const primaryColor = b?.primaryColor ?? DEFAULT_BRANDING.primaryColor;
    return {
      tenantId: tenant.id,
      displayName: b?.displayName || tenant.companyName,
      logoObjectKey: b?.logoObjectKey ?? null,
      logoUrl: b?.logoUrl ?? null,
      logoMimeType: b?.logoMimeType ?? null,
      logoSizeBytes: b?.logoSizeBytes ?? null,
      primaryColor,
      secondaryColor: b?.secondaryColor ?? DEFAULT_BRANDING.secondaryColor,
      accentColor: b?.accentColor ?? DEFAULT_BRANDING.accentColor,
      onPrimaryColor: getAccessibleTextColor(primaryColor),
    };
  },

  async upsertBranding(input) {
    const db = getDb();
    return db.$transaction(async (tx) => {
      const saved = await tx.tenantBranding.upsert({
        where: { tenantId: input.tenantId },
        create: {
          tenantId: input.tenantId,
          displayName: input.displayName,
          primaryColor: input.primaryColor,
          secondaryColor: input.secondaryColor,
          accentColor: input.accentColor,
          logoObjectKey: input.logoObjectKey,
          logoUrl: input.logoUrl,
          logoMimeType: input.logoMimeType,
          logoSizeBytes: input.logoSizeBytes,
        },
        update: {
          displayName: input.displayName,
          primaryColor: input.primaryColor,
          secondaryColor: input.secondaryColor,
          accentColor: input.accentColor,
          logoObjectKey: input.logoObjectKey,
          logoUrl: input.logoUrl,
          logoMimeType: input.logoMimeType,
          logoSizeBytes: input.logoSizeBytes,
        },
      });

      const tenant = await tx.tenant.findUniqueOrThrow({
        where: { id: input.tenantId },
        select: { companyName: true },
      });

      await tx.auditLog.create({
        data: {
          tenantId: input.tenantId,
          actorUserId: input.actorUserId,
          action: "TENANT_BRANDING_UPDATED",
          targetType: "TenantBranding",
          targetId: saved.id,
          requestId: input.requestId,
        },
      });

      return {
        tenantId: input.tenantId,
        displayName: saved.displayName || tenant.companyName,
        logoObjectKey: saved.logoObjectKey,
        logoUrl: saved.logoUrl,
        logoMimeType: saved.logoMimeType,
        logoSizeBytes: saved.logoSizeBytes,
        primaryColor: saved.primaryColor,
        secondaryColor: saved.secondaryColor,
        accentColor: saved.accentColor,
        onPrimaryColor: getAccessibleTextColor(saved.primaryColor),
      };
    });
  },
};

export async function getTenantBranding(
  tenantId: string,
  repo: BrandingRepo = prismaBrandingRepo,
): Promise<TenantBrandingData> {
  const branding = await repo.getByTenantId(tenantId);
  if (!branding) {
    throw new NotFoundError("Workspace not found", "WORKSPACE_NOT_FOUND");
  }
  return branding;
}

export async function updateTenantBranding(
  tenantId: string,
  actorUserId: string,
  rawInput: unknown,
  requestId: string,
  repo: BrandingRepo = prismaBrandingRepo,
): Promise<TenantBrandingData> {
  const input = updateBrandingSchema.parse(rawInput);
  validateBrandingAccessibility(input.primaryColor, input.accentColor);

  if (input.logoMimeType || input.logoSizeBytes) {
    validateLogoUploadMetadata({
      mimeType: input.logoMimeType ?? "",
      sizeBytes: input.logoSizeBytes ?? 0,
    });
  }

  if (input.logoObjectKey && !input.logoObjectKey.startsWith(`tenants/${tenantId}/branding/`)) {
    throw new BadRequestError("Logo object key is not scoped to this tenant", "INVALID_OBJECT_KEY");
  }

  return repo.upsertBranding({
    tenantId,
    actorUserId,
    requestId,
    displayName: input.displayName ? input.displayName.trim() : null,
    primaryColor: input.primaryColor,
    secondaryColor: input.secondaryColor,
    accentColor: input.accentColor,
    logoObjectKey: input.logoObjectKey ?? null,
    logoUrl: input.logoUrl ? input.logoUrl : null,
    logoMimeType: input.logoMimeType ?? null,
    logoSizeBytes: input.logoSizeBytes ?? null,
  });
}

export function buildTenantCssVariables(branding: TenantBrandingData): Record<string, string> {
  return {
    "--tenant-primary": branding.primaryColor,
    "--tenant-secondary": branding.secondaryColor,
    "--tenant-accent": branding.accentColor,
    "--tenant-on-primary": branding.onPrimaryColor,
  };
}
