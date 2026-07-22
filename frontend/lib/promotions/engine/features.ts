export interface FeatureFlags {
  walletEnabled: boolean;
  cashbackEnabled: boolean;
  loyaltyEnabled: boolean;
  stackingEnabled: boolean;
  analyticsEnabled: boolean;
  auditEnabled: boolean;
  simulationEnabled: boolean;
}

export const PromotionFeatureFlags: FeatureFlags = {
  walletEnabled: true,
  cashbackEnabled: true,
  loyaltyEnabled: true,
  stackingEnabled: true,
  analyticsEnabled: true,
  auditEnabled: true,
  simulationEnabled: true,
};
