// ─────────────────────────────────────────────────────────────
// Admin → Procurement Adapter
// Bridges purchase order authorization levels based on user roles
// ─────────────────────────────────────────────────────────────

export class AdminProcurementAdapter {
  /**
   * Evaluates PO approvals permissions.
   */
  public verifyProcurementApprovalRight(roleId: string): boolean {
    return roleId === "role_admin";
  }
}
export const adminProcurementAdapter = new AdminProcurementAdapter();
