import { describe, expect, it } from "vitest";
import { ZodError } from "zod";
import { BadRequestError } from "@/lib/errors";
import { signCloudinaryLogoUpload } from "@/modules/branding/cloudinary";
import {
  buildTenantCssVariables,
  getAccessibleTextColor,
  getContrastRatio,
  MAX_LOGO_SIZE_BYTES,
  updateBrandingSchema,
  updateTenantBranding,
  validateBrandingAccessibility,
  validateLogoUploadMetadata,
  verifyImageMagicBytes,
  type BrandingRepo,
  type TenantBrandingData,
} from "@/modules/branding/service";

function createInMemoryBrandingRepo(tenantId: string) {
  let saved: TenantBrandingData = {
    tenantId,
    displayName: "Acme Corp",
    logoObjectKey: null,
    logoUrl: null,
    logoMimeType: null,
    logoSizeBytes: null,
    primaryColor: "#4935E8",
    secondaryColor: "#111116",
    accentColor: "#315BFF",
    onPrimaryColor: "#FFFFFF",
  };

  const repo: BrandingRepo = {
    async getByTenantId(id) {
      return id === tenantId ? saved : null;
    },
    async upsertBranding(input) {
      saved = {
        tenantId: input.tenantId,
        displayName: input.displayName ?? "Acme Corp",
        logoObjectKey: input.logoObjectKey,
        logoUrl: input.logoUrl,
        logoMimeType: input.logoMimeType,
        logoSizeBytes: input.logoSizeBytes,
        primaryColor: input.primaryColor,
        secondaryColor: input.secondaryColor,
        accentColor: input.accentColor,
        onPrimaryColor: getAccessibleTextColor(input.primaryColor),
      };
      return saved;
    },
  };

  return { repo };
}

describe("branding color & contrast validation", () => {
  it("rejects invalid hex colors and CSS injection strings", () => {
    expect(() =>
      updateBrandingSchema.parse({
        primaryColor: "#4935E8; background: url(evil)",
        secondaryColor: "#111116",
        accentColor: "#315BFF",
      }),
    ).toThrow(ZodError);

    expect(() =>
      updateBrandingSchema.parse({
        primaryColor: "red",
        secondaryColor: "#111116",
        accentColor: "#315BFF",
      }),
    ).toThrow(ZodError);
  });

  it("computes WCAG contrast ratios and rejects low-contrast primary colors", () => {
    expect(getContrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 1);
    expect(getAccessibleTextColor("#4935E8")).toBe("#FFFFFF");
    expect(getAccessibleTextColor("#FFFFFF")).toBe("#111116");

    // #E5E5E5 is too light against white surfaces (< 3.0:1)
    expect(() => validateBrandingAccessibility("#E5E5E5", "#315BFF")).toThrow(BadRequestError);
  });

  it("builds safe CSS variables from validated branding", async () => {
    const { repo } = createInMemoryBrandingRepo("tenant-a");
    const updated = await updateTenantBranding(
      "tenant-a",
      "admin-1",
      {
        displayName: "Acme Robotics",
        primaryColor: "#4935e8",
        secondaryColor: "#111116",
        accentColor: "#315bff",
        logoObjectKey: "tenants/tenant-a/branding/logo-1.png",
        logoMimeType: "image/png",
        logoSizeBytes: 1024,
      },
      "req-1",
      repo,
    );

    expect(updated.primaryColor).toBe("#4935E8");
    expect(buildTenantCssVariables(updated)).toEqual({
      "--tenant-primary": "#4935E8",
      "--tenant-secondary": "#111116",
      "--tenant-accent": "#315BFF",
      "--tenant-on-primary": "#FFFFFF",
    });
  });

  it("rejects cross-tenant logoObjectKey references", async () => {
    const { repo } = createInMemoryBrandingRepo("tenant-a");
    await expect(
      updateTenantBranding(
        "tenant-a",
        "admin-1",
        {
          primaryColor: "#4935E8",
          secondaryColor: "#111116",
          accentColor: "#315BFF",
          logoObjectKey: "tenants/tenant-b/branding/logo-1.png",
        },
        "req-2",
        repo,
      ),
    ).rejects.toBeInstanceOf(BadRequestError);
  });
});

describe("malicious upload & magic-byte validation", () => {
  it("rejects SVG, HTML, oversized files, and path traversal filenames", () => {
    expect(() =>
      validateLogoUploadMetadata({ mimeType: "image/svg+xml", sizeBytes: 500 }),
    ).toThrow(BadRequestError);

    expect(() =>
      validateLogoUploadMetadata({
        mimeType: "image/png",
        sizeBytes: MAX_LOGO_SIZE_BYTES + 1,
      }),
    ).toThrow(BadRequestError);

    expect(() =>
      validateLogoUploadMetadata({
        mimeType: "image/png",
        sizeBytes: 500,
        fileName: "../../evil.png",
      }),
    ).toThrow(BadRequestError);
  });

  it("verifies real image magic bytes and rejects disguised scripts", () => {
    const pngHeader = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    expect(verifyImageMagicBytes(pngHeader, "image/png")).toBe(true);

    const htmlPayload = new TextEncoder().encode("<script>alert(1)</script>");
    expect(verifyImageMagicBytes(htmlPayload, "image/png")).toBe(false);
    expect(verifyImageMagicBytes(htmlPayload, "image/jpeg")).toBe(false);
    expect(verifyImageMagicBytes(htmlPayload, "image/webp")).toBe(false);
  });

  it("signs Cloudinary logo uploads strictly scoped to the tenant folder", () => {
    const signed = signCloudinaryLogoUpload(
      "tenant-a",
      { mimeType: "image/png", sizeBytes: 4096, fileName: "logo.png" },
      { cloudName: "demo", apiKey: "key", apiSecret: "secret" },
    );
    expect(signed.folder).toBe("tenants/tenant-a/branding");
    expect(signed.publicId.startsWith("tenants/tenant-a/branding/logo-")).toBe(true);
    expect(signed.signature).toMatch(/^[a-f0-9]{40}$/);
  });
});
