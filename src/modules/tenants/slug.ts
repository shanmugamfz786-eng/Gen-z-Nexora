export const RESERVED_SUBDOMAINS = new Set<string>([
  "www",
  "admin",
  "api",
  "portal",
  "support",
  "mail",
  "assets",
  "status",
  "auth",
]);

const SLUG_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

export function isValidSlugFormat(slug: string): boolean {
  return SLUG_REGEX.test(slug);
}

export function isReservedSlug(slug: string): boolean {
  return RESERVED_SUBDOMAINS.has(slug.toLowerCase());
}

/**
 * Generates a normalized URL-safe base slug from a company name.
 * Avoids reserved system slugs and enforces 2..50 char base length so
 * collision suffixes (-2, -abc1) always fit within the 63-char DNS label limit.
 */
export function generateBaseSlug(companyName: string): string {
  const normalized = companyName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50)
    .replace(/-+$/g, "");

  if (!normalized || normalized.length < 2 || isReservedSlug(normalized)) {
    return normalized && !isReservedSlug(normalized) ? `${normalized}-co` : "client-ws";
  }

  return normalized;
}

export type HostResolution =
  | { kind: "admin_portal" }
  | { kind: "tenant"; slug: string }
  | { kind: "reserved"; slug: string }
  | { kind: "invalid_host" };

function normalizeHost(rawHost: string): string {
  return rawHost.trim().toLowerCase();
}

function stripPort(host: string): string {
  const idx = host.indexOf(":");
  return idx === -1 ? host : host.slice(0, idx);
}

/**
 * Parses a request Host header against the configured APP_BASE_DOMAIN.
 * Rejects unknown hosts, multi-level nested subdomains, and reserved slugs.
 */
export function parseTenantHost(rawHost: string | null | undefined, appBaseDomain: string): HostResolution {
  if (!rawHost) {
    return { kind: "invalid_host" };
  }

  const host = normalizeHost(rawHost);
  const base = normalizeHost(appBaseDomain);

  // Reject hosts containing whitespace, path separators, or userinfo (@)
  if (/[\s/@\\]/.test(host)) {
    return { kind: "invalid_host" };
  }

  if (host === base) {
    return { kind: "admin_portal" };
  }

  const hostNoPort = stripPort(host);
  const baseNoPort = stripPort(base);

  // If base domain specifies a port, require exact port match when port is present
  const basePort = base.includes(":") ? base.slice(base.indexOf(":")) : "";
  const hostPort = host.includes(":") ? host.slice(host.indexOf(":")) : "";
  if (basePort && hostPort !== basePort) {
    return { kind: "invalid_host" };
  }

  const suffix = `.${baseNoPort}`;
  if (!hostNoPort.endsWith(suffix)) {
    return { kind: "invalid_host" };
  }

  const subPart = hostNoPort.slice(0, hostNoPort.length - suffix.length);
  // Reject empty or multi-level subdomains (e.g. "a.b.portal.genzneuralx.com")
  if (!subPart || subPart.includes(".")) {
    return { kind: "invalid_host" };
  }

  if (!isValidSlugFormat(subPart)) {
    return { kind: "invalid_host" };
  }

  if (isReservedSlug(subPart)) {
    return { kind: "reserved", slug: subPart };
  }

  return { kind: "tenant", slug: subPart };
}
