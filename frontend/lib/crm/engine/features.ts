// ─────────────────────────────────────────────────────────────
// CRM Feature Flags Configuration
// Toggles CRM modules dynamically
// ─────────────────────────────────────────────────────────────

export interface CrmFeatureFlags {
  wallet: boolean;
  loyalty: boolean;
  cashback: boolean;
  birthdayRewards: boolean;
  recommendations: boolean;
  customerSegmentation: boolean;
  customerTimeline: boolean;
  customerAnalytics: boolean;
  referralProgram: boolean;
  giftCards: boolean;
}

export const defaultCrmFeatureFlags: CrmFeatureFlags = {
  wallet: true,
  loyalty: true,
  cashback: true,
  birthdayRewards: true,
  recommendations: true,
  customerSegmentation: true,
  customerTimeline: true,
  customerAnalytics: true,
  referralProgram: false,
  giftCards: false,
};

class FeatureFlagsRegistry {
  private flags = { ...defaultCrmFeatureFlags };

  public get(key: keyof CrmFeatureFlags): boolean {
    return this.flags[key];
  }

  public set(key: keyof CrmFeatureFlags, value: boolean): void {
    this.flags[key] = value;
  }

  public getAll(): CrmFeatureFlags {
    return { ...this.flags };
  }
}

export const crmFeatureFlags = new FeatureFlagsRegistry();
