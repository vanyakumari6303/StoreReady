// ─────────────────────────────────────────────────────────────
// Rule-Based CRM Recommendations Engine
// Generates upsell and cross-sell suggestions from order histories
// ─────────────────────────────────────────────────────────────

import { SalesOrder } from "@/types/api";
import { ProductRecommendation } from "../types";

export class CrmRecommendationsEngine {
  /**
   * Generates product recommendations based on simple cross-selling rules.
   */
  public generate(orders: SalesOrder[]): ProductRecommendation[] {
    const recommendations: ProductRecommendation[] = [];

    // Fallback recommendation when no order history exists
    if (orders.length === 0) {
      recommendations.push({
        productId: "rec_welcome_rice",
        productName: "Premium Basmati Rice",
        recommendationType: "next_purchase",
        reason: "Welcome offer: High demand daily grain catalog.",
        discountPercentage: 10,
      });
      return recommendations;
    }

    // Tally purchase lines
    const productCounts: Record<string, number> = {};
    orders.forEach((o) => {
      o.items?.forEach((i) => {
        productCounts[i.product_id] = (productCounts[i.product_id] || 0) + i.quantity;
      });
    });

    const favoriteProduct = Object.entries(productCounts).sort((a, b) => b[1] - a[1])[0]?.[0];

    if (favoriteProduct) {
      recommendations.push({
        productId: "rec_oil_combo",
        productName: "Organic Sunflower Oil 1L",
        recommendationType: "cross_sell",
        reason: "Frequently bought together with your favorite grains.",
        discountPercentage: 15,
      });
    }

    return recommendations;
  }
}
export const crmRecommendationsEngine = new CrmRecommendationsEngine();
