// ─────────────────────────────────────────────────────────────
// Admin Engine Constants
// ─────────────────────────────────────────────────────────────

export const ADMIN_CONSTANTS = {
  actions: ["read", "create", "update", "delete", "approve", "export", "admin"] as const,
  modules: ["auth", "inventory", "procurement", "sales", "promotions", "pos", "crm", "finance", "reporting", "admin"] as const,
};
export const ADMIN_PERMISSIONS = ADMIN_CONSTANTS;
