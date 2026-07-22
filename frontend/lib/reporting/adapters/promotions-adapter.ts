// ─────────────────────────────────────────────────────────────
// Reporting → Promotions Adapter
// Retrieves applied promotions coupon values
// ─────────────────────────────────────────────────────────────

import { Promotion } from "@/lib/promotions/types";

export interface PromotionsReportMetrics {
  discountsTotal: number;
}

export class PromotionsReportAdapter {
  /**
   * Aggregates active promo lists.
   */
  public summarizePromotions(promos: Promotion[]): PromotionsReportMetrics {
    const discountsTotal = promos.reduce((sum, p) => sum + (p.value || 0), 0);
    return {
      discountsTotal,
    };
  }
}
export const promotionsReportAdapter = new PromotionsReportAdapter();
