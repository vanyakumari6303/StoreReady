// ─────────────────────────────────────────────────────────────
// CRM → Promotions Adapter
// Feeds CRM segmentation tags to PromotionEngine filters
// ─────────────────────────────────────────────────────────────

import { LoyaltyProfile } from "../types";

export interface PromoCustomerDetails {
  customerId: string;
  loyaltyTier: string;
  walletBalance: number;
  segment: string;
}

/**
 * Maps CRM loyalty profile details to PromotionCustomer parameters.
 */
export function mapLoyaltyToPromoCustomer(
  profile: LoyaltyProfile
): PromoCustomerDetails {
  return {
    customerId: profile.customerId,
    loyaltyTier: profile.level,
    walletBalance: profile.walletBalance,
    segment: profile.tags[0] || "retail",
  };
}
