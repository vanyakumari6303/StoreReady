// ─────────────────────────────────────────────────────────────
// POS Engine Calculator
// Pure functions computing cart subtotals and discounts
// ─────────────────────────────────────────────────────────────

import { PosCartItem } from "../types";

/**
 * Computes the raw subtotal sum of all cart line items.
 */
export function calculateRawSubtotal(items: PosCartItem[]): number {
  return items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
}

/**
 * Recalculates cart items and resolves line totals.
 */
export function recalculateCartItems(
  items: PosCartItem[]
): PosCartItem[] {
  return items.map((item) => {
    const rawSub = item.unitPrice * item.quantity;
    const subtotal = Math.max(0, rawSub - (item.discount || 0) + (item.tax || 0));
    return {
      ...item,
      subtotal,
    };
  });
}
