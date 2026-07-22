import { PromotionExecutionContext, PromotionCustomer, PromotionCartItem } from "../types";

export interface OrdersCustomerData {
  id: string;
  tenantId: string;
  loyaltyTier?: string;
  walletBalance?: number;
}

export interface OrdersItemData {
  productId: string;
  quantity: number;
  unitPrice: number;
  category?: string;
}

export function translateOrdersContext(
  customer: OrdersCustomerData,
  items: OrdersItemData[],
  couponCode?: string
): PromotionExecutionContext {
  const promoCustomer: PromotionCustomer = {
    id: customer.id,
    tenantId: customer.tenantId,
    loyaltyTier: customer.loyaltyTier || "bronze",
    walletBalance: customer.walletBalance || 0,
  };

  const cart: PromotionCartItem[] = items.map((item) => ({
    productId: item.productId,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    categoryId: item.category,
  }));

  return {
    customer: promoCustomer,
    cart,
    coupon: couponCode,
    useWallet: false,
    tenantId: customer.tenantId,
    date: new Date().toISOString(),
    isSimulation: false,
  };
}
