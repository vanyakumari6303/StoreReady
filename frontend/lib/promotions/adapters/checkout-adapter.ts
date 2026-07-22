import { PromotionExecutionContext, PromotionCustomer, PromotionCartItem } from "../types";

export interface CheckoutCustomerData {
  userId: string;
  tenantId: string;
  tier?: string;
  balance?: number;
  segments?: string[];
  birthdate?: string;
}

export interface CheckoutCartItemData {
  id: string;
  qty: number;
  price: number;
  categoryName?: string;
}

export function translateCheckoutContext(
  customer: CheckoutCustomerData,
  items: CheckoutCartItemData[],
  couponCode?: string,
  useWallet: boolean = false
): PromotionExecutionContext {
  const promoCustomer: PromotionCustomer = {
    id: customer.userId,
    tenantId: customer.tenantId,
    loyaltyTier: customer.tier || "bronze",
    walletBalance: customer.balance || 0,
    segment: customer.segments?.[0] || "regular",
    birthday: customer.birthdate,
  };

  const cart: PromotionCartItem[] = items.map((item) => ({
    productId: item.id,
    quantity: item.qty,
    unitPrice: item.price,
    categoryId: item.categoryName,
  }));

  return {
    customer: promoCustomer,
    cart,
    coupon: couponCode,
    useWallet,
    tenantId: customer.tenantId,
    date: new Date().toISOString(),
    isSimulation: false,
  };
}
