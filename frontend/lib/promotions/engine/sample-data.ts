import { Promotion, PromotionCustomer, PromotionCartItem } from "../types";

export const SAMPLE_CUSTOMERS: PromotionCustomer[] = [
  {
    id: "cust_VIP_001",
    tenantId: "tenant_demo",
    name: "Aarav Sharma",
    email: "aarav.sharma@example.com",
    loyaltyTier: "gold",
    walletBalance: 500,
    segment: "vip",
    birthday: "1992-07-15",
  },
  {
    id: "cust_NEW_002",
    tenantId: "tenant_demo",
    name: "Priya Patel",
    email: "priya.patel@example.com",
    loyaltyTier: "bronze",
    walletBalance: 0,
    segment: "new",
    birthday: "1998-04-20",
  },
  {
    id: "cust_REG_003",
    tenantId: "tenant_demo",
    name: "Amit Verma",
    email: "amit.verma@example.com",
    loyaltyTier: "silver",
    walletBalance: 120,
    segment: "regular",
    birthday: "1990-11-05",
  },
];

export const SAMPLE_CARTS: Record<string, PromotionCartItem[]> = {
  groceryHeavy: [
    { productId: "prod_milk_01", quantity: 3, unitPrice: 60, categoryId: "Grocery" },
    { productId: "prod_bread_02", quantity: 2, unitPrice: 40, categoryId: "Grocery" },
    { productId: "prod_cheese_03", quantity: 1, unitPrice: 240, categoryId: "Dairy" },
  ],
  highValueElectronics: [
    { productId: "prod_phone_11", quantity: 1, unitPrice: 15000, categoryId: "Electronics" },
    { productId: "prod_cable_12", quantity: 2, unitPrice: 450, categoryId: "Electronics" },
  ],
  mixedBag: [
    { productId: "prod_shampoo_21", quantity: 1, unitPrice: 180, categoryId: "Personal Care" },
    { productId: "prod_apple_22", quantity: 5, unitPrice: 30, categoryId: "Grocery" },
  ],
};

export const SAMPLE_PROMOTIONS: Promotion[] = [
  {
    id: "promo_monsoon_15",
    tenantId: "tenant_demo",
    version: 1,
    priority: 3,
    status: "running",
    category: "SEASONAL",
    type: "percentage",
    scope: "order",
    value: 15,
    rules: {
      minPurchaseAmount: 1000,
    },
    schedule: {
      startDate: "2026-06-01",
      endDate: "2026-08-31",
    },
    limits: {
      globalUsageLimit: 500,
    },
    name: "Monsoon Season Discount",
    isCoupon: false,
    timesRedeemed: 42,
    source: "LOCAL",
    syncStatus: "synced",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "promo_happy_hour_flat",
    tenantId: "tenant_demo",
    version: 1,
    priority: 1,
    status: "running",
    category: "FLASH",
    type: "flat",
    scope: "category",
    value: 100,
    rules: {
      minPurchaseAmount: 500,
      targetCategories: ["Grocery"],
    },
    schedule: {
      startDate: new Date().toISOString().split("T")[0],
      endDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      happyHour: true,
      startTime: "16:00",
      endTime: "20:00",
    },
    limits: {
      perCustomerLimit: 2,
    },
    name: "Happy Hour Grocery flat ₹100 Off",
    isCoupon: false,
    timesRedeemed: 8,
    source: "LOCAL",
    syncStatus: "synced",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export const SAMPLE_COUPONS: Promotion[] = [
  {
    id: "coupon_vip_30",
    tenantId: "tenant_demo",
    version: 1,
    priority: 2,
    status: "running",
    category: "COUPON",
    type: "percentage",
    scope: "order",
    value: 30,
    rules: {
      minPurchaseAmount: 3000,
      targetLoyaltyTiers: ["gold", "platinum"],
    },
    schedule: {
      startDate: "2026-01-01",
      endDate: "2026-12-31",
    },
    limits: {
      globalUsageLimit: 100,
      perCustomerLimit: 1,
    },
    name: "Gold VIP Premium 30% Coupon",
    isCoupon: true,
    code: "GOLDVIP30",
    timesRedeemed: 15,
    source: "LOCAL",
    syncStatus: "synced",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];
