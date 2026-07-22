import { PromotionExecutionContext, PromotionCustomer, PromotionCartItem } from "../types";

export interface StockSkuData {
  sku: string;
  qtyInStock: number;
  price: number;
  categoryId?: string;
  brand?: string;
}

export function translateInventoryContext(
  tenantId: string,
  skus: StockSkuData[]
): PromotionExecutionContext {
  const promoCustomer: PromotionCustomer = {
    id: "system_inventory_markdown",
    tenantId,
  };

  const cart: PromotionCartItem[] = skus.map((sku) => ({
    productId: sku.sku,
    quantity: sku.qtyInStock,
    unitPrice: sku.price,
    categoryId: sku.categoryId,
  }));

  return {
    customer: promoCustomer,
    cart,
    useWallet: false,
    tenantId,
    date: new Date().toISOString(),
    isSimulation: true,
  };
}
