// ─────────────────────────────────────────────────────────────
// Admin → Reporting Adapter
// Restricts dashboard query visibility based on RBAC permissions
// ─────────────────────────────────────────────────────────────

export class AdminReportingAdapter {
  /**
   * Restricts snapshot visual permissions.
   */
  public verifyReportingScope(roleId: string): boolean {
    return ["role_admin", "role_auditor"].includes(roleId);
  }
}
export const adminReportingAdapter = new AdminReportingAdapter();
