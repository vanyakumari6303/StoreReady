// ─────────────────────────────────────────────────────────────
// Admin Feature Flags Configuration
// Toggles Admin modules dynamically
// ─────────────────────────────────────────────────────────────

export interface AdminFeatureFlags {
  RBAC: boolean;
  MFA: boolean;
  APIKeys: boolean;
  Audits: boolean;
  SecurityPolicies: boolean;
}

export const defaultAdminFeatureFlags: AdminFeatureFlags = {
  RBAC: true,
  MFA: true,
  APIKeys: true,
  Audits: true,
  SecurityPolicies: true,
};

class AdminFeatureFlagsRegistry {
  private flags = { ...defaultAdminFeatureFlags };

  public get(key: keyof AdminFeatureFlags): boolean {
    return this.flags[key];
  }

  public set(key: keyof AdminFeatureFlags, value: boolean): void {
    this.flags[key] = value;
  }

  public getAll(): AdminFeatureFlags {
    return { ...this.flags };
  }
}

export const adminFeatureFlags = new AdminFeatureFlagsRegistry();
export { AdminFeatureFlagsRegistry };
