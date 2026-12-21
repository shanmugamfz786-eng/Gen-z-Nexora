import { describe, expect, it } from "vitest";
import { isReservedSlug, isValidSlugFormat, parseTenantHost } from "@/modules/tenants/slug";

describe("slug validation & host parsing", () => {
  const baseDomain = "portal.genzneuralx.com";

  it("identifies the central admin portal host", () => {
    expect(parseTenantHost("portal.genzneuralx.com", baseDomain)).toEqual({
      kind: "admin_portal",
    });
    expect(parseTenantHost("PORTAL.GENZNEURALX.COM", baseDomain)).toEqual({
      kind: "admin_portal",
    });
  });

  it("extracts valid tenant subdomains", () => {
    expect(parseTenantHost("acme.portal.genzneuralx.com", baseDomain)).toEqual({
      kind: "tenant",
      slug: "acme",
    });
    expect(parseTenantHost("north-star-99.portal.genzneuralx.com", baseDomain)).toEqual({
      kind: "tenant",
      slug: "north-star-99",
    });
  });

  it("rejects reserved system subdomains", () => {
    for (const slug of ["www", "admin", "api", "portal", "support", "mail", "assets", "status", "auth"]) {
      expect(isReservedSlug(slug)).toBe(true);
      expect(parseTenantHost(`${slug}.portal.genzneuralx.com`, baseDomain)).toEqual({
        kind: "reserved",
        slug,
      });
    }
  });

  it("rejects unknown hosts, nested subdomains, and spoofed host strings", () => {
    expect(parseTenantHost(null, baseDomain)).toEqual({ kind: "invalid_host" });
    expect(parseTenantHost("evil.com", baseDomain)).toEqual({ kind: "invalid_host" });
    expect(parseTenantHost("a.b.portal.genzneuralx.com", baseDomain)).toEqual({
      kind: "invalid_host",
    });
    expect(parseTenantHost("acme.portal.genzneuralx.com@evil.com", baseDomain)).toEqual({
      kind: "invalid_host",
    });
    expect(parseTenantHost("acme.portal.genzneuralx.com/path", baseDomain)).toEqual({
      kind: "invalid_host",
    });
  });

  it("supports local dev domains with ports", () => {
    expect(parseTenantHost("lvh.me:3000", "lvh.me:3000")).toEqual({ kind: "admin_portal" });
    expect(parseTenantHost("acme.lvh.me:3000", "lvh.me:3000")).toEqual({
      kind: "tenant",
      slug: "acme",
    });
    expect(parseTenantHost("acme.lvh.me:9999", "lvh.me:3000")).toEqual({
      kind: "invalid_host",
    });
  });

  it("validates slug format rules", () => {
    expect(isValidSlugFormat("acme")).toBe(true);
    expect(isValidSlugFormat("a1")).toBe(true);
    expect(isValidSlugFormat("-acme")).toBe(false);
    expect(isValidSlugFormat("acme-")).toBe(false);
    expect(isValidSlugFormat("Acme")).toBe(false);
  });
});
