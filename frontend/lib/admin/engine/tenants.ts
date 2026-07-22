// ─────────────────────────────────────────────────────────────
// Admin Engine Tenant Management
// Restricts queries matching authorized tenant context ID
// ─────────────────────────────────────────────────────────────

export class AdminTenantsManager {
  /**
   * Compares request context tenant scopes.
   */
  public verifyTenantScope(targetTenantId: string, currentTenantId: string): boolean {
    return targetTenantId === currentTenantId;
  }
}
export const adminTenantsManager = new AdminTenantsManager();
