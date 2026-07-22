// ─────────────────────────────────────────────────────────────
// Admin → Inventory Adapter
// Bridges product warehouses limits based on user stores profile
// ─────────────────────────────────────────────────────────────

export class AdminInventoryAdapter {
  /**
   * Checks if user has permission to write off shrinkage value.
   */
  public verifyShrinkageRight(roleId: string): boolean {
    return roleId === "role_admin";
  }
}
export const adminInventoryAdapter = new AdminInventoryAdapter();
