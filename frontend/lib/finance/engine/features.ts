// ─────────────────────────────────────────────────────────────
// Finance Feature Flags Configuration
// Toggles Finance modules dynamically
// ─────────────────────────────────────────────────────────────

export interface FinanceFeatureFlags {
  generalLedger: boolean;
  cashFlow: boolean;
  trialBalance: boolean;
  budgeting: boolean;
  forecasting: boolean;
  multiCurrency: boolean;
  taxReports: boolean;
  periodLock: boolean;
  reconciliation: boolean;
  auditTrail: boolean;
}

export const defaultFinanceFeatureFlags: FinanceFeatureFlags = {
  generalLedger: true,
  cashFlow: true,
  trialBalance: true,
  budgeting: false,
  forecasting: false,
  multiCurrency: false,
  taxReports: true,
  periodLock: true,
  reconciliation: true,
  auditTrail: true,
};

class FeatureFlagsRegistry {
  private flags = { ...defaultFinanceFeatureFlags };

  public get(key: keyof FinanceFeatureFlags): boolean {
    return this.flags[key];
  }

  public set(key: keyof FinanceFeatureFlags, value: boolean): void {
    this.flags[key] = value;
  }

  public getAll(): FinanceFeatureFlags {
    return { ...this.flags };
  }
}

export const financeFeatureFlags = new FeatureFlagsRegistry();
export { FeatureFlagsRegistry };
