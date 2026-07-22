// ─────────────────────────────────────────────────────────────
// POS Feature Flags Configurations
// Allows toggling features like offline mode, thermal printing, etc.
// ─────────────────────────────────────────────────────────────

export interface PosFeatureFlags {
  offlineMode: boolean;
  wallet: boolean;
  loyalty: boolean;
  barcodeScanner: boolean;
  splitPayments: boolean;
  thermalPrinting: boolean;
  refundWorkflow: boolean;
  selfCheckout: boolean;
  parkedCarts: boolean;
  giftCards: boolean;
  storeCredit: boolean;
}

export const defaultPosFeatureFlags: PosFeatureFlags = {
  offlineMode: true,
  wallet: true,
  loyalty: true,
  barcodeScanner: true,
  splitPayments: true,
  thermalPrinting: true,
  refundWorkflow: true,
  selfCheckout: false,
  parkedCarts: true,
  giftCards: false,
  storeCredit: false,
};

class FeatureFlagsRegistry {
  private flags: PosFeatureFlags = { ...defaultPosFeatureFlags };

  public get(key: keyof PosFeatureFlags): boolean {
    return this.flags[key];
  }

  public set(key: keyof PosFeatureFlags, value: boolean): void {
    this.flags[key] = value;
  }

  public getAll(): PosFeatureFlags {
    return { ...this.flags };
  }

  public update(newFlags: Partial<PosFeatureFlags>): void {
    this.flags = { ...this.flags, ...newFlags };
  }
}

export const posFeatureFlags = new FeatureFlagsRegistry();
