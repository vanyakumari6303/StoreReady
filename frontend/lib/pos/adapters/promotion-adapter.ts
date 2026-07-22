// ─────────────────────────────────────────────────────────────
// POS → Promotions Adapter
// Interfaces with the frozen promotions module
// ─────────────────────────────────────────────────────────────

import type { PosCartItem, PosTransactionContext } from "../types";
import type { PromotionExecutionContext, PromotionCartItem, PromotionCustomer } from "../../promotions/types";

/**
 * Maps POS transaction parameters into PromotionExecutionContext
 * to evaluate discounts dynamically via the frozen PromotionEngine.
 */
export function mapPosToPromotionContext(
  context: PosTransactionContext,
  couponCode?: string
): PromotionExecutionContext {
  // Map POS customer info
  const customer: PromotionCustomer = {
    id: context.customer?.id || "guest",
    tenantId: context.tenantId,
    loyaltyTier: context.customer?.loyaltyPoints && context.customer.loyaltyPoints >= 500 ? "premium" : "standard",
    walletBalance: context.customer?.walletBalance || 0,
    segment: context.customer ? "retail" : "guest",
  };

  // Map POS cart items
  const cart: PromotionCartItem[] = context.cart.map((item) => ({
    productId: item.productId,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    categoryId: item.categoryId,
    brandId: item.brandId,
    supplierId: item.supplierId,
  }));

  return {
    customer,
    cart,
    coupon: couponCode,
    useWallet: context.useWallet,
    tenantId: context.tenantId,
    date: context.date || new Date().toISOString(),
    isSimulation: false,
    orderId: context.transactionId,
  };
}
