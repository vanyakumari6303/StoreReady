// ─────────────────────────────────────────────────────────────
// Procurement → Promotions Adapter
// Supplier-funded rebates via PromotionEngine (frozen M9)
// ─────────────────────────────────────────────────────────────

import { PurchaseOrder, EnterpriseSupplier } from "../types";
import type { PromotionExecutionContext, PromotionCartItem, PromotionCustomer } from "../../promotions/types";

/**
 * Maps a Purchase Order and its Supplier into a PromotionExecutionContext
 * so the frozen PromotionEngine can evaluate supplier-funded rebates.
 *
 * The Promotion Engine treats:
 * - Supplier as "Customer" (for rule matching via loyaltyTier / segment)
 * - PO line items as "Cart items" (for scope filtering)
 *
 * This adapter does NOT modify the PromotionEngine.
 * It only translates procurement domain models into the existing engine's input format.
 */
export function mapPOToPromotionContext(
  po: PurchaseOrder,
  supplier: EnterpriseSupplier
): PromotionExecutionContext {
  // Map supplier to PromotionCustomer
  const customer: PromotionCustomer = {
    id: supplier.id,
    tenantId: supplier.tenantId,
    loyaltyTier: supplier.isPreferred ? "preferred" : "standard",
    walletBalance: 0,
    segment: supplier.category || "general",
  };

  // Map PO line items to PromotionCartItems
  const cart: PromotionCartItem[] = po.lineItems.map((item) => ({
    productId: item.productId,
    quantity: item.quantity,
    unitPrice: item.unitCost,
    categoryId: item.categoryId,
    supplierId: supplier.id,
  }));

  return {
    customer,
    cart,
    useWallet: false,
    tenantId: po.tenantId,
    date: new Date().toISOString(),
    isSimulation: false,
    orderId: po.id,
    sessionId: `po_rebate_${po.poNumber}`,
  };
}

/**
 * Extracts the rebate discount amount from a PromotionEngine execution result.
 * This is called after the PromotionEngine processes the mapped context.
 */
export function extractRebateAmount(executionResult: {
  discount: number;
  appliedPromotions: { id: string; name: string; discountAmount: number }[];
}): {
  rebateAmount: number;
  appliedRebates: { promotionId: string; name: string; amount: number }[];
} {
  const appliedRebates = executionResult.appliedPromotions.map((p) => ({
    promotionId: p.id,
    name: p.name,
    amount: p.discountAmount,
  }));

  return {
    rebateAmount: executionResult.discount,
    appliedRebates,
  };
}
