// ─────────────────────────────────────────────────────────────
// Admin Engine Feature Flags Manager
// Handles overrides per tenant/store assignments
// ─────────────────────────────────────────────────────────────

import { FeatureFlag } from "../types";

export class AdminFeatureFlagsManager {
  private flags = new Map<string, FeatureFlag>();

  constructor() {
    this.register("ExecutiveDashboard", true, "Enables executive aggregation screens");
    this.register("Forecasting", true, "Enables statistical forecasts calculations");
  }

  public register(key: string, enabled: boolean, description: string): void {
    this.flags.set(key, { key, enabled, description });
  }

  public isEnabled(key: string): boolean {
    return this.flags.get(key)?.enabled ?? false;
  }

  public setEnabled(key: string, enabled: boolean): void {
    const existing = this.flags.get(key);
    if (existing) {
      existing.enabled = enabled;
    }
  }

  public getAll(): FeatureFlag[] {
    return Array.from(this.flags.values());
  }
}
export const adminFeatureFlagsManager = new AdminFeatureFlagsManager();
