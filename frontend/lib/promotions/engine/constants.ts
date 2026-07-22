import { PromotionCategory, PromotionType, Promotion } from "../types";

export const PROMOTION_CATEGORIES: PromotionCategory[] = [
  "SEASONAL",
  "FLASH",
  "LOYALTY",
  "COUPON",
  "CLEARANCE",
  "WELCOME",
  "BIRTHDAY",
  "MANUAL",
  "AUTOMATED",
];

export const PROMOTION_TYPES: { type: PromotionType; label: string }[] = [
  { type: "percentage", label: "Percentage Discount" },
  { type: "flat", label: "Flat Discount" },
  { type: "buy_x_get_y", label: "Buy X Get Y (BOGO)" },
  { type: "free_shipping", label: "Free Shipping" },
  { type: "cashback", label: "Cashback to Wallet" },
  { type: "loyalty_bonus", label: "Loyalty Points Multiplier" },
  { type: "store_credit", label: "Store Credit Bonus" },
];

/**
 * State Machine Transition Matrix
 * key: current status
 * value: allowed next statuses
 */
export const ALLOWED_STATUS_TRANSITIONS: Record<string, string[]> = {
  draft: ["scheduled", "running", "archived"],
  scheduled: ["running", "paused", "expired"],
  running: ["paused", "expired"],
  paused: ["running", "expired"],
  expired: ["archived"],
  archived: [], // Terminal status
};

/**
 * Predefined Promotion Preset Templates
 */
export const PROMOTION_PRESETS: Partial<Promotion>[] = [
  {
    name: "Festival Campaign Sale",
    category: "SEASONAL",
    type: "percentage",
    scope: "order",
    value: 15,
    priority: 3,
    isCoupon: false,
    rules: {
      minPurchaseAmount: 2000,
    },
    schedule: {
      startDate: new Date().toISOString().split("T")[0],
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      festivalCampaign: true,
    },
    limits: {
      globalUsageLimit: 1000,
      perCustomerLimit: 1,
    },
  },
  {
    name: "Happy Hour Weekend Flash",
    category: "FLASH",
    type: "flat",
    scope: "category",
    value: 200,
    priority: 1,
    isCoupon: false,
    rules: {
      minPurchaseAmount: 1500,
      targetCategories: ["Grocery", "Dairy", "Beverages"],
    },
    schedule: {
      startDate: new Date().toISOString().split("T")[0],
      endDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      weekendsOnly: true,
      happyHour: true,
      startTime: "17:00",
      endTime: "21:00",
    },
    limits: {
      globalUsageLimit: 200,
    },
  },
  {
    name: "Buy 2 Get 1 Free (BOGO)",
    category: "CLEARANCE",
    type: "buy_x_get_y",
    scope: "product",
    value: 100, // 100% off the free item
    priority: 2,
    isCoupon: false,
    rules: {
      minQuantity: 3,
      targetProducts: [], // To be populated with specific product ID
    },
    schedule: {
      startDate: new Date().toISOString().split("T")[0],
      endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    },
    limits: {},
  },
  {
    name: "Loyalty Premium Booster",
    category: "LOYALTY",
    type: "loyalty_bonus",
    scope: "segment",
    value: 2, // Double points
    priority: 3,
    isCoupon: false,
    rules: {
      targetLoyaltyTiers: ["gold", "platinum", "diamond"],
    },
    schedule: {
      startDate: new Date().toISOString().split("T")[0],
      endDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    },
    limits: {},
  },
  {
    name: "New Account Welcome Credit",
    category: "WELCOME",
    type: "store_credit",
    scope: "customer",
    value: 150, // ₹150 credit
    priority: 4,
    isCoupon: true,
    code: "WELCOME150",
    rules: {
      onlyFirstOrder: true,
    },
    schedule: {
      startDate: new Date().toISOString().split("T")[0],
      endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    },
    limits: {
      perCustomerLimit: 1,
    },
  },
  {
    name: "Special Birthday Month Discount",
    category: "BIRTHDAY",
    type: "percentage",
    scope: "customer",
    value: 20, // 20% off
    priority: 2,
    isCoupon: true,
    code: "BBDAY20",
    rules: {
      // Checked dynamically by birthday month rules
    },
    schedule: {
      startDate: new Date().toISOString().split("T")[0],
      endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    },
    limits: {
      perCustomerLimit: 1,
    },
  },
];
