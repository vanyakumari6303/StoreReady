import { PromotionCustomer, PromotionCartItem, Promotion } from "./types";

export const FIXTURE_CUSTOMERS = {
  vip: {
    id: "cust_VIP_001",
    tenantId: "tenant_test",
    loyaltyTier: "gold",
    walletBalance: 1000,
    segment: "vip",
  } as PromotionCustomer,
  regular: {
    id: "cust_REG_002",
    tenantId: "tenant_test",
    loyaltyTier: "bronze",
    walletBalance: 0,
    segment: "regular",
  } as PromotionCustomer,
  wholesale: {
    id: "cust_WHOLE_003",
    tenantId: "tenant_test",
    loyaltyTier: "platinum",
    walletBalance: 5000,
    segment: "wholesale",
  } as PromotionCustomer,
  birthday: {
    id: "cust_BDAY_004",
    tenantId: "tenant_test",
    loyaltyTier: "silver",
    walletBalance: 200,
    birthday: "1995-07-01",
  } as PromotionCustomer,
};

export const FIXTURE_CARTS = {
  large: [
    { productId: "prod_elec_01", quantity: 2, unitPrice: 2000, categoryId: "Electronics" },
    { productId: "prod_milk_02", quantity: 5, unitPrice: 60, categoryId: "Grocery" },
  ] as PromotionCartItem[],
  small: [
    { productId: "prod_milk_02", quantity: 1, unitPrice: 60, categoryId: "Grocery" },
  ] as PromotionCartItem[],
};

export const FIXTURE_PROMOTIONS: Record<string, Promotion> = {
  flashSale: {
    id: "promo_flash_100",
    tenantId: "tenant_test",
    version: 1,
    priority: 1,
    status: "running",
    category: "FLASH",
    type: "flat",
    scope: "order",
    value: 100,
    rules: { minPurchaseAmount: 500 },
    schedule: { startDate: "2026-01-01", endDate: "2026-12-31" },
    limits: {},
    name: "Fixture Flash Sale ₹100",
    isCoupon: false,
    timesRedeemed: 0,
    source: "LOCAL",
    syncStatus: "synced",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  expiredCoupon: {
    id: "promo_expired_coupon",
    tenantId: "tenant_test",
    version: 1,
    priority: 3,
    status: "expired",
    category: "COUPON",
    type: "percentage",
    scope: "order",
    value: 20,
    rules: {},
    schedule: { startDate: "2025-01-01", endDate: "2025-12-31" },
    limits: {},
    name: "Expired Coupon",
    isCoupon: true,
    code: "EXPIRED20",
    timesRedeemed: 0,
    source: "LOCAL",
    syncStatus: "synced",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
};
