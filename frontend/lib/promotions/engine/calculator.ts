import { Promotion, PromotionCartItem } from "../types";
import { registry } from "./registry";

/**
 * Pure delegate calculator that queries the registry for the appropriate pricing strategy.
 */
export function calculateDiscountAmount(
  promotion: Promotion,
  subtotal: number,
  items: PromotionCartItem[]
): number {
  try {
    const strategy = registry.get(promotion.type);
    return strategy.calculate(promotion, subtotal, items);
  } catch (e) {
    console.error("Calculator strategy delegation failed:", e);
    return 0;
  }
}
