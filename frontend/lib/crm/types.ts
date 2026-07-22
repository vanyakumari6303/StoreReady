// ─────────────────────────────────────────────────────────────
// StoreReady Milestone 12 — CRM & Loyalty Platform
// Core Types and Interface Definitions
// ─────────────────────────────────────────────────────────────

import { Customer, SalesOrder } from "@/types/api";

export type LoyaltyLevel = "bronze" | "silver" | "gold" | "platinum" | "diamond";

// ───── CRM Models ─────

export interface WalletTransaction {
  id: string;
  type: "credit" | "debit" | "refund" | "cashback" | "promotional" | "expiry";
  amount: number;
  date: string;
  reason: string;
  referenceId?: string;
}

export interface CrmReminder {
  id: string;
  title: string;
  dueDate: string;
  completed: boolean;
  createdAt: string;
}

export interface LoyaltyProfile {
  customerId: string;
  tenantId: string;
  points: number;
  walletBalance: number;
  level: LoyaltyLevel;
  birthday?: string;
  notes?: string;
  gstNumber?: string;
  tags: string[];
  reminders: CrmReminder[];
  ledger: WalletTransaction[];
  version: number;
}

export type ActivityEventType =
  | "REGISTERED"
  | "FIRST_PURCHASE"
  | "ORDER_PLACED"
  | "ORDER_CANCELLED"
  | "RETURN"
  | "COUPON_USED"
  | "LOYALTY_REDEEMED"
  | "LOYALTY_EARNED"
  | "NOTE_ADDED"
  | "PROFILE_UPDATED"
  | "REMINDER_SET"
  | "REMINDER_COMPLETED"
  | "TAGS_UPDATED"
  | "TIER_UPGRADE"
  | "WALLET_CREDITED";

export interface ActivityEvent {
  id: string;
  customerId: string;
  type: ActivityEventType;
  timestamp: string;
  metadata?: Record<string, unknown>;
}

export interface CustomerCLV {
  customerId: string;
  totalRevenue: number;
  totalOrders: number;
  averageOrderValue: number;
  healthScore: number; // 0-100 score
  recencyDays: number;
  frequencyScore: number;
  monetaryScore: number;
}

export interface ProductRecommendation {
  productId: string;
  productName: string;
  recommendationType: "cross_sell" | "upsell" | "next_purchase" | "tier_incentive";
  reason: string;
  discountPercentage?: number;
}

// ───── Event Catalog types ─────

export type CrmEventType =
  | "CUSTOMER_CREATED"
  | "CUSTOMER_UPDATED"
  | "POINTS_EARNED"
  | "POINTS_REDEEMED"
  | "LOYALTY_UPGRADED"
  | "LOYALTY_DOWNGRADED"
  | "WALLET_CREDITED"
  | "WALLET_DEBITED"
  | "SEGMENT_UPDATED"
  | "RECOMMENDATION_GENERATED"
  | "PROFILE_IMPORTED";

// ───── Future Types Envelopes (Types Only) ─────

export interface GiftCard {
  id: string;
  code: string;
  balance: number;
  status: "active" | "disabled" | "exhausted";
}

export interface ReferralReward {
  id: string;
  referrerId: string;
  refereeId: string;
  pointsAwarded: number;
}

export interface MembershipSubscription {
  id: string;
  customerId: string;
  planName: string;
  status: "active" | "cancelled" | "expired";
  expiresAt: string;
}

export interface CouponWallet {
  id: string;
  customerId: string;
  couponCodes: string[];
}

export interface SubscriptionBenefits {
  freeShipping: boolean;
  doublePoints: boolean;
}

export interface StoreCredit {
  id: string;
  customerId: string;
  amount: number;
  expiresAt?: string;
}

export interface CustomerPreferenceProfile {
  customerId: string;
  categories: string[];
  optInEmail: boolean;
  optInSMS: boolean;
}

// ───── Strategy & Rule Interfaces ─────

export interface ILoyaltyStrategy {
  calculatePoints(amount: number): number;
}

export interface IWalletStrategy {
  applyTransaction(balance: number, amount: number): number;
}

export interface IRecommendationStrategy {
  generate(orders: SalesOrder[]): ProductRecommendation[];
}

export interface ICrmRule {
  evaluate(profile: LoyaltyProfile, orders: SalesOrder[]): boolean;
}

// ───── Repository & Engine Interfaces ─────

export interface CrmExecutionTrace {
  step: string;
  before: unknown;
  after: unknown;
  description: string;
}

export interface CrmActivityResult {
  success: boolean;
  profile: LoyaltyProfile;
  trace: CrmExecutionTrace[];
  errors: string[];
  metadata: {
    processingTimeMs: number;
    repositoryReads: number;
    repositoryWrites: number;
    rulesEvaluated: number;
    strategiesExecuted: number;
    eventsPublished: number;
  };
}

export interface ICrmRepository {
  getProfile(customerId: string): Promise<LoyaltyProfile>;
  saveProfile(profile: LoyaltyProfile): Promise<LoyaltyProfile>;
  getActivities(customerId: string): Promise<ActivityEvent[]>;
  saveActivity(event: ActivityEvent): Promise<ActivityEvent>;
  logEvent(tenantId: string, details: string): Promise<void>;
  subscribe(callback: () => void): () => void;
}

export interface ICrmEngine {
  processActivity(customerId: string, type: ActivityEventType, metadata?: Record<string, unknown>): Promise<CrmActivityResult>;
  simulateActivity(customerId: string, type: ActivityEventType, metadata?: Record<string, unknown>): Promise<CrmActivityResult>;
  calculateCLV(customerId: string): Promise<CustomerCLV>;
  generateRecommendations(customerId: string): Promise<ProductRecommendation[]>;
}

export type CrmNotificationType = "tier_upgrade" | "wallet_credited" | "birthday" | "reminder_due" | "points_converted";

export interface CrmNotification {
  id: string;
  type: CrmNotificationType;
  customerId: string;
  customerName: string;
  message: string;
  emoji: string;
  timestamp: string;
  read: boolean;
}
