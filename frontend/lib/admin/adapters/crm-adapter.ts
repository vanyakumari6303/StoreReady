// ─────────────────────────────────────────────────────────────
// Admin → CRM Adapter
// Integrates client data access rules with RBAC policies
// ─────────────────────────────────────────────────────────────

export class AdminCrmAdapter {
  /**
   * Evaluates VIP data lookups visibility rules.
   */
  public verifyCrmAccess(roleId: string): boolean {
    return ["role_admin", "role_auditor"].includes(roleId);
  }
}
export const adminCrmAdapter = new AdminCrmAdapter();
