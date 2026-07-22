// ─────────────────────────────────────────────────────────────
// CRM Segmentation Engine
// Standardizes RFM rule definitions and customer tagging
// ─────────────────────────────────────────────────────────────

import { CustomerCLV, LoyaltyProfile } from "../types";
import { CrmEngineConfig } from "./config";

/**
 * Classifies customer profiles into RFM segmentation tags
 * based on lifetime value and purchase counts.
 */
export function classifyCustomerTags(
  profile: LoyaltyProfile,
  clv: CustomerCLV
): string[] {
  const tags: string[] = [];

  // LTV Check (VIP)
  if (clv.totalRevenue >= CrmEngineConfig.segments.highValueLtvCutoff) {
    tags.push("VIP");
  } else if (clv.totalRevenue >= 10000) {
    tags.push("High Value");
  }

  // Frequency Check
  if (clv.totalOrders >= CrmEngineConfig.segments.highFrequencyOrderCount) {
    tags.push("Frequent Buyer");
  }

  // Recency Check (Dormancy risk)
  if (clv.recencyDays > CrmEngineConfig.segments.dormantDaysLimit) {
    tags.push("Dormant");
  } else if (clv.recencyDays > 45) {
    tags.push("At Risk");
  } else {
    tags.push("Active Member");
  }

  // Welcome check
  if (clv.totalOrders === 0) {
    tags.push("New Customer");
  }

  return tags;
}
