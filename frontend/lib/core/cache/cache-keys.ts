// ─────────────────────────────────────────────────────────────
// StoreReady Core — Cache Keys Namespaces
// Provides standardized namespaces and helper builders for keys
// ─────────────────────────────────────────────────────────────

export const CACHE_NAMESPACES = {
  session: "session",
  rbac: "rbac",
  roles: "roles",
  security: "security",
  jwt: "jwt",
};

export function buildCacheKey(namespace: keyof typeof CACHE_NAMESPACES, subKey: string): string {
  return `${CACHE_NAMESPACES[namespace]}:${subKey}`;
}
