// ─────────────────────────────────────────────────────────────
// Admin → Finance Adapter
// Bridges ledger settings adjustments with global admin policies
// ─────────────────────────────────────────────────────────────

export class AdminFinanceAdapter {
  /**
   * Confirms user permission to modify financial closed periods.
   */
  public verifyFinanceEditScope(roleId: string): boolean {
    return roleId === "role_admin";
  }
}
export const adminFinanceAdapter = new AdminFinanceAdapter();
