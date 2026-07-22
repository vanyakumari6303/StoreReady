import { PromotionExecutionContext, PromotionCustomer, PromotionCartItem } from "../types";

export interface SupplierBillData {
  supplierId: string;
  tenantId: string;
  ratingTier?: string;
}

export interface PurchaseOrderItem {
  itemId: string;
  qtyOrdered: number;
  wholesaleCost: number;
  category?: string;
}

export function translateProcurementContext(
  supplier: SupplierBillData,
  items: PurchaseOrderItem[]
): PromotionExecutionContext {
  // Map supplier attributes to the customer parameters for matching rules (e.g. tier, segments)
  const promoCustomer: PromotionCustomer = {
    id: supplier.supplierId,
    tenantId: supplier.tenantId,
    loyaltyTier: supplier.ratingTier || "standard",
  };

  const cart: PromotionCartItem[] = items.map((item) => ({
    productId: item.itemId,
    quantity: item.qtyOrdered,
    unitPrice: item.wholesaleCost,
    categoryId: item.category,
  }));

  return {
    customer: promoCustomer,
    cart,
    useWallet: false,
    tenantId: supplier.tenantId,
    date: new Date().toISOString(),
    isSimulation: true, // Procurement rebate calculations do not commit changes to sales tables
  };
}
