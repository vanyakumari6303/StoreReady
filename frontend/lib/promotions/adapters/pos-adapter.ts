import { PromotionExecutionContext, PromotionCustomer, PromotionCartItem } from "../types";

export interface PosSessionData {
  cashierId: string;
  terminalId: string;
  tenantId: string;
}

export interface PosTransactionItem {
  barcode: string;
  quantity: number;
  price: number;
  category?: string;
}

export function translatePosContext(
  session: PosSessionData,
  customer: { id: string; tier?: string; wallet?: number } | null,
  items: PosTransactionItem[],
  scannedCoupon?: string
): PromotionExecutionContext {
  const promoCustomer: PromotionCustomer = {
    id: customer?.id || "walk_in_guest",
    tenantId: session.tenantId,
    loyaltyTier: customer?.tier || "bronze",
    walletBalance: customer?.wallet || 0,
  };

  const cart: PromotionCartItem[] = items.map((item) => ({
    productId: item.barcode,
    quantity: item.quantity,
    unitPrice: item.price,
    categoryId: item.category,
  }));

  return {
    customer: promoCustomer,
    cart,
    coupon: scannedCoupon,
    useWallet: false,
    tenantId: session.tenantId,
    date: new Date().toISOString(),
    isSimulation: false,
  };
}
