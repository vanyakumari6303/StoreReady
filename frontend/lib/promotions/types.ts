import { Customer } from "@/types/api";

export type PromotionStatus = "draft" | "scheduled" | "running" | "paused" | "expired" | "archived";

export type PromotionType =
  | "percentage"
  | "flat"
  | "buy_x_get_y"
  | "free_shipping"
  | "cashback"
  | "loyalty_bonus"
  | "store_credit";

export type PromotionCategory =
  | "SEASONAL"
  | "FLASH"
  | "LOYALTY"
  | "COUPON"
  | "CLEARANCE"
  | "WELCOME"
  | "BIRTHDAY"
  | "MANUAL"
  | "AUTOMATED";

export type PromotionScope =
  | "order"
  | "product"
  | "category"
  | "brand"
  | "supplier"
  | "segment"
  | "customer"
  | "loyalty_tier";

export type PromotionSource = "LOCAL" | "REMOTE" | "SYNCED";

export type SyncStatus = "pending" | "synced" | "conflict";

export enum PromotionErrorCode {
  PROMO_EXPIRED = "PROMO_EXPIRED",
  PROMO_PAUSED = "PROMO_PAUSED",
  MIN_SUBTOTAL = "MIN_SUBTOTAL",
  CATEGORY_MISMATCH = "CATEGORY_MISMATCH",
  TIER_MISMATCH = "TIER_MISMATCH",
  OUTSIDE_SCHEDULE = "OUTSIDE_SCHEDULE",
  LIMIT_REACHED = "LIMIT_REACHED",
  STACKING_CONFLICT = "STACKING_CONFLICT",
  INVALID_COUPON = "INVALID_COUPON",
  UNKNOWN = "UNKNOWN",
}

export type AuditAction =
  | "CREATED"
  | "UPDATED"
  | "ACTIVATED"
  | "PAUSED"
  | "ARCHIVED"
  | "DELETED"
  | "DUPLICATED"
  | "REDEEMED"
  | "FAILED"
  | "IMPORTED"
  | "EXPORTED";

export interface CalculationStep {
  step: string;
  before: number;
  change: number;
  after: number;
  description: string;
}

export interface PromotionCustomer extends Partial<Customer> {
  id: string;
  tenantId: string;
  loyaltyTier?: string;
  walletBalance?: number;
  segment?: string;
  birthday?: string;
}

export interface PromotionCartItem {
  productId: string;
  quantity: number;
  unitPrice: number;
  categoryId?: string;
  brandId?: string;
  supplierId?: string;
}

export interface PromotionExecutionContext {
  customer: PromotionCustomer;
  cart: PromotionCartItem[];
  coupon?: string;
  useWallet: boolean;
  tenantId: string;
  date: string;
  isSimulation: boolean;
  orderId?: string;
  sessionId?: string;
}

export interface ValidationResult {
  valid: boolean;
  code?: PromotionErrorCode;
  message?: string;
}

export interface PromotionRules {
  minPurchaseAmount?: number;
  maxPurchaseAmount?: number;
  minQuantity?: number;
  onlyFirstOrder?: boolean;
  onlyReturningCustomer?: boolean;
  targetLoyaltyTiers?: string[];
  targetCustomerSegments?: string[];
  targetCategories?: string[];
  targetProducts?: string[];
  targetBrands?: string[];
  targetSuppliers?: string[];
  requireGst?: boolean;
  requireWholesale?: boolean;
  allowedPaymentMethods?: string[];
  minWalletBalance?: number;
  birthdayMonthCheck?: boolean;
}

export interface PromotionSchedule {
  startDate: string;
  endDate: string;
  startTime?: string; // HH:MM
  endTime?: string;   // HH:MM
  weekdaysOnly?: boolean;
  weekendsOnly?: boolean;
  festivalCampaign?: boolean;
  happyHour?: boolean;
}

export interface PromotionLimits {
  globalUsageLimit?: number;
  perCustomerLimit?: number;
  perDayLimit?: number;
}

export interface Promotion {
  id: string;
  tenantId: string;
  version: number;
  priority: number;
  status: PromotionStatus;
  category: PromotionCategory;
  type: PromotionType;
  scope: PromotionScope;
  value: number; // percentage value, flat value, points ratio, etc.
  rules: PromotionRules;
  schedule: PromotionSchedule;
  limits: PromotionLimits;
  code?: string; // for coupon promotions
  name: string;
  isCoupon: boolean;
  timesRedeemed: number;
  source: PromotionSource;
  syncStatus: SyncStatus;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
}

export interface PromotionHistory {
  id: string;
  promotionId: string;
  action: AuditAction;
  timestamp: string;
  details: string;
  createdBy?: string;
}

export interface PromotionAnalyticsResult {
  kpis: {
    activeCount: number;
    runningCount: number;
    scheduledCount: number;
    expiredCount: number;
    totalRedemptions: number;
    redemptionRate: number;
    totalDiscount: number;
    influencedRevenue: number;
    avgDiscount: number;
    avgOrderValueAfter: number;
    roiScore: number;
  };
  charts: {
    couponUsage: { name: string; value: number }[];
    campaignPerformance: { name: string; revenue: number; discount: number }[];
    redemptionTrend: { date: string; count: number }[];
  };
  insights: string[];
  health: {
    status: "healthy" | "warning" | "poor";
    score: number;
    description: string;
  };
  topPromotion: Promotion | null;
  lowestPromotion: Promotion | null;
  unusedCoupons: string[];
  expiringCampaigns: { id: string; name: string; daysLeft: number }[];
}

export interface IPromotionRepository {
  getAll(tenantId: string): Promise<Promotion[]>;
  getById(tenantId: string, id: string): Promise<Promotion | null>;
  save(tenantId: string, promo: Promotion): Promise<Promotion>;
  delete(tenantId: string, id: string): Promise<boolean>;
  duplicate(tenantId: string, id: string): Promise<Promotion>;
  toggleStatus(tenantId: string, id: string): Promise<Promotion>;
  archive(tenantId: string, id: string): Promise<Promotion>;
  getHistory(tenantId: string, promoId?: string): Promise<PromotionHistory[]>;
  logEvent(tenantId: string, promoId: string, action: AuditAction, details: string): Promise<void>;
  generateCoupon(prefix: string, length: number): string;
  exportJson(tenantId: string): Promise<string>;
  importJson(tenantId: string, data: string): Promise<boolean>;
  subscribe(callback: () => void): () => void;
  unsubscribe(callback: () => void): void;
}

export interface IPromotionEngine {
  calculateFinalInvoice(context: PromotionExecutionContext): Promise<PromotionExecutionResult>;
  simulateInvoice(context: PromotionExecutionContext): Promise<PromotionExecutionResult>;
  validatePromotion(promotion: Promotion, context: PromotionExecutionContext): Promise<ValidationResult>;
  previewPromotion(promotion: Promotion): Promise<string>;
  calculateAnalytics(timeRange: "today" | "7d" | "30d" | "90d" | "quarter" | "year" | "allTime" | "custom", tenantId: string): Promise<PromotionAnalyticsResult>;
  importPromotions(tenantId: string, data: string): Promise<boolean>;
  exportPromotions(tenantId: string): Promise<string>;
}

export type AnalyticsTimeRange = "today" | "7d" | "30d" | "90d" | "quarter" | "year" | "allTime" | "custom";

export interface PromotionExecutionResult {
  success: boolean;
  subtotal: number;
  discount: number;
  cashback: number;
  walletDeduction: number;
  tax: number;
  finalTotal: number;
  rewardPoints: number;
  appliedPromotions: { id: string; name: string; discountAmount: number; }[];
  skippedPromotions: { id: string; name: string; reasonCode: PromotionErrorCode; message: string; }[];
  executionTrace: CalculationStep[];
  metadata: {
    processingTimeMs: number;
    evaluatedPromotionCount: number;
    appliedPromotionCount: number;
    skippedPromotionCount: number;
    calculationComplexity: number;
    repositoryReadCount: number;
  };
}
