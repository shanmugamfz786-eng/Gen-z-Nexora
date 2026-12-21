import { BadRequestError } from "@/lib/errors";

/**
 * Builds a strictly tenant-scoped cache key so cached entries can never collide
 * or leak across tenant boundaries.
 */
export function buildTenantCacheKey(tenantId: string, namespace: string, key: string): string {
  if (!tenantId || !namespace || !key) {
    throw new BadRequestError("tenantId, namespace, and key are required for cache keys");
  }
  return `tenant:${tenantId}:${namespace}:${key}`;
}
