// ─────────────────────────────────────────────────────────────
// Admin → POS Adapter
// Restricts terminal cashier shifts access policies
// ─────────────────────────────────────────────────────────────

export class AdminPosAdapter {
  /**
   * Restricts cashier access to billing checkout POS modules.
   */
  public verifyPosBillingRight(roleId: string): boolean {
    return ["role_admin", "role_cashier"].includes(roleId);
  }
}
export const adminPosAdapter = new AdminPosAdapter();
