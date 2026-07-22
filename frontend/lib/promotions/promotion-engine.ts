import {
  Promotion,
  PromotionHistory,
  PromotionExecutionContext,
  PromotionExecutionResult,
  ValidationResult,
  IPromotionRepository,
  IPromotionEngine,
  CalculationStep,
  PromotionErrorCode,
  PromotionAnalyticsResult,
  AuditAction,
} from "./types";
import { PromotionEngineConfig } from "./engine/config";
import { PromotionFeatureFlags } from "./engine/features";
import { ruleRegistry } from "./engine/rule-registry";
import { calculateDiscountAmount } from "./engine/calculator";
import { analyticsRegistry } from "./engine/plugins";
import { LocalPromotionRepository } from "./promotion-repository";
import { evaluateStatus } from "./engine/scheduler";
import { promotionEventBus } from "./events";

export interface EngineDependencies {
  repository: IPromotionRepository;
  config: typeof PromotionEngineConfig;
}

export type EngineHookCallback<T> = (data: T) => void | Promise<void>;

export interface EngineLifecycleHooks {
  beforeValidation?: EngineHookCallback<PromotionExecutionContext>;
  afterValidation?: EngineHookCallback<{ context: PromotionExecutionContext; eligibleCount: number }>;
  beforeCalculation?: EngineHookCallback<{ context: PromotionExecutionContext; eligiblePromos: Promotion[] }>;
  afterCalculation?: EngineHookCallback<{ result: PromotionExecutionResult }>;
  beforeApply?: EngineHookCallback<{ promo: Promotion; subtotal: number }>;
  afterApply?: EngineHookCallback<{ promo: Promotion; discount: number; subtotalAfter: number }>;
}

export class PromotionEngine implements IPromotionEngine {
  private repository: IPromotionRepository;
  private config: typeof PromotionEngineConfig;
  private hooks: EngineLifecycleHooks = {};

  constructor(dependencies: EngineDependencies) {
    this.repository = dependencies.repository;
    this.config = dependencies.config;
  }

  public registerHooks(hooks: EngineLifecycleHooks) {
    this.hooks = { ...this.hooks, ...hooks };
  }

  public async calculateFinalInvoice(
    context: PromotionExecutionContext
  ): Promise<PromotionExecutionResult> {
    const startTime = Date.now();
    let repoReadCount = 0;

    if (this.hooks.beforeValidation) {
      await this.hooks.beforeValidation(context);
    }

    // 1. Validate customer
    if (!context.customer || !context.customer.id) {
      throw new Error("Invalid customer context provided.");
    }

    // 2. Validate cart
    if (!context.cart || context.cart.length === 0) {
      return this.createEmptyResult(0, startTime, 0);
    }

    const subtotal = context.cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const totalQuantity = context.cart.reduce((sum, item) => sum + item.quantity, 0);

    // 3. Load active promotions
    repoReadCount++;
    const allPromos = await this.repository.getAll(context.customer.tenantId);

    // 4. Evaluate schedules and dynamically update active states
    const activePromos = allPromos.filter((p) => {
      const nextStatus = evaluateStatus(p.schedule, p.status, context.date);
      if (nextStatus !== p.status) {
        p.status = nextStatus;
        repoReadCount++;
        this.repository.save(context.customer.tenantId, p).catch(console.error);
        promotionEventBus.emit("PROMOTION_EXPIRED", context.customer.tenantId, { id: p.id, name: p.name });
      }
      return p.status === "running";
    });

    const appliedPromotions: { id: string; name: string; discountAmount: number }[] = [];
    const skippedPromotions: { id: string; name: string; reasonCode: PromotionErrorCode; message: string }[] = [];
    const executionTrace: CalculationStep[] = [];
    const explanation: string[] = [];

    let runningTotal = subtotal;
    executionTrace.push({
      step: "Subtotal",
      before: subtotal,
      change: 0,
      after: subtotal,
      description: `Initial cart value computed from ${totalQuantity} items.`,
    });

    // 5. Evaluate eligibility rules via registry & 6. Filter valid promotions
    const eligiblePromos: Promotion[] = [];
    
    let couponPromo: Promotion | undefined;
    if (context.coupon) {
      const cleanCoupon = context.coupon.trim().toUpperCase();
      couponPromo = activePromos.find((p) => p.isCoupon && p.code?.trim().toUpperCase() === cleanCoupon);
      
      if (!couponPromo) {
        skippedPromotions.push({
          id: "coupon_invalid",
          name: context.coupon,
          reasonCode: PromotionErrorCode.INVALID_COUPON,
          message: "Coupon code does not exist or has expired.",
        });
        explanation.push(`✖ Coupon code "${context.coupon}" is invalid or expired.`);
      }
    }

    for (const promo of activePromos) {
      if (promo.isCoupon && promo.id !== couponPromo?.id) {
        continue; // Skip inactive coupons
      }

      // Delegate evaluation checks directly to modular rule-registry subclasses
      const validation = ruleRegistry.evaluateAll(promo, context);

      if (validation.valid) {
        eligiblePromos.push(promo);
      } else {
        skippedPromotions.push({
          id: promo.id,
          name: promo.name,
          reasonCode: validation.code || PromotionErrorCode.UNKNOWN,
          message: validation.message || "Rule mismatch.",
        });
        explanation.push(`✖ ${promo.name} skipped (${validation.message})`);
        promotionEventBus.emit("PROMOTION_SKIPPED", context.customer.tenantId, {
          id: promo.id,
          reasonCode: validation.code,
        });
      }
    }

    if (this.hooks.afterValidation) {
      await this.hooks.afterValidation({ context, eligibleCount: eligiblePromos.length });
    }

    if (this.hooks.beforeCalculation) {
      await this.hooks.beforeCalculation({ context, eligiblePromos });
    }

    // 7. Sort by priority
    const categoryScores: Record<string, number> = {
      FLASH: 1,
      CLEARANCE: 2,
      SEASONAL: 3,
      COUPON: 4,
      CASHBACK: 5,
      LOYALTY: 6,
      WELCOME: 7,
      BIRTHDAY: 8,
      MANUAL: 9,
      AUTOMATED: 10,
    };

    eligiblePromos.sort((a, b) => {
      if (a.priority !== b.priority) {
        return a.priority - b.priority;
      }
      const scoreA = categoryScores[a.category] || 10;
      const scoreB = categoryScores[b.category] || 10;
      if (scoreA !== scoreB) {
        return scoreA - scoreB;
      }
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });

    // 8. Resolve stacking conflicts
    const resolvedPromos: Promotion[] = [];
    const stackingEnabled = PromotionFeatureFlags.stackingEnabled && this.config.defaultStacking;

    for (const promo of eligiblePromos) {
      if (resolvedPromos.length === 0) {
        resolvedPromos.push(promo);
        continue;
      }

      if (!stackingEnabled) {
        skippedPromotions.push({
          id: promo.id,
          name: promo.name,
          reasonCode: PromotionErrorCode.STACKING_CONFLICT,
          message: "Stacking is disabled. Highest priority promotion applied.",
        });
        explanation.push(`✖ ${promo.name} skipped (Stacking is disabled)`);
        continue;
      }

      const hasCoupon = resolvedPromos.some((p) => p.isCoupon);
      const isPercentage = promo.type === "percentage";
      const hasPercentage = resolvedPromos.some((p) => p.type === "percentage");

      if (promo.isCoupon && hasCoupon) {
        skippedPromotions.push({
          id: promo.id,
          name: promo.name,
          reasonCode: PromotionErrorCode.STACKING_CONFLICT,
          message: "Cannot stack multiple coupon codes.",
        });
        continue;
      }

      if (isPercentage && hasPercentage) {
        skippedPromotions.push({
          id: promo.id,
          name: promo.name,
          reasonCode: PromotionErrorCode.STACKING_CONFLICT,
          message: "Cannot stack multiple percentage discounts.",
        });
        continue;
      }

      resolvedPromos.push(promo);
    }

    // 9. Apply discounts
    let totalDiscount = 0;
    let cashbackAward = 0;
    let extraPoints = 0;

    for (const promo of resolvedPromos) {
      if (this.hooks.beforeApply) {
        await this.hooks.beforeApply({ promo, subtotal: runningTotal });
      }

      const discount = calculateDiscountAmount(promo, runningTotal, context.cart);
      if (discount > 0) {
        const before = runningTotal;
        runningTotal = Math.max(0, runningTotal - discount);
        totalDiscount += discount;

        appliedPromotions.push({ id: promo.id, name: promo.name, discountAmount: discount });
        executionTrace.push({
          step: promo.name,
          before,
          change: -discount,
          after: runningTotal,
          description: `Applied ${promo.type} promotion discount.`,
        });
        explanation.push(`✔ ${promo.name} applied: -₹${discount}`);

        if (!context.isSimulation) {
          promo.timesRedeemed += 1;
          repoReadCount++;
          this.repository.save(context.tenantId, promo).catch(console.error);
          this.repository.logEvent(
            context.tenantId,
            promo.id,
            "REDEEMED",
            `Customer ${context.customer.id} redeemed promotion with discount ₹${discount}`
          );
        }

        // Emit Applied event
        promotionEventBus.emit("PROMOTION_APPLIED", context.customer.tenantId, {
          id: promo.id,
          discountAmount: discount,
          finalSubtotal: runningTotal,
        });

        if (this.hooks.afterApply) {
          await this.hooks.afterApply({ promo, discount, subtotalAfter: runningTotal });
        }
      }

      if (promo.type === "cashback" && PromotionFeatureFlags.cashbackEnabled) {
        cashbackAward += (runningTotal * promo.value) / 100;
      }
      if (promo.type === "loyalty_bonus" && PromotionFeatureFlags.loyaltyEnabled) {
        extraPoints += Math.round((runningTotal / 100) * promo.value);
      }
      if (promo.type === "store_credit" && PromotionFeatureFlags.walletEnabled) {
        cashbackAward += promo.value;
      }
    }

    // 10. Apply store credits / wallet
    let walletUsed = 0;
    if (context.useWallet && PromotionFeatureFlags.walletEnabled && context.customer.walletBalance && context.customer.walletBalance > 0) {
      const before = runningTotal;
      walletUsed = Math.min(runningTotal, context.customer.walletBalance);
      runningTotal = Math.max(0, runningTotal - walletUsed);

      executionTrace.push({
        step: "Wallet Credit",
        before,
        change: -walletUsed,
        after: runningTotal,
        description: `Applied wallet store balance deduction.`,
      });
    }

    // 11. Calculate GST (tax)
    const taxAmount = runningTotal * this.config.gstRate;
    const beforeGst = runningTotal;
    runningTotal += taxAmount;

    executionTrace.push({
      step: "GST Tax",
      before: beforeGst,
      change: taxAmount,
      after: runningTotal,
      description: `Computed standard GST surcharge at ${(this.config.gstRate * 100).toFixed(0)}%.`,
    });

    const basePoints = Math.round(runningTotal / 100) * this.config.rewardPointRatio;
    const finalPoints = PromotionFeatureFlags.loyaltyEnabled ? (basePoints + extraPoints) : 0;

    const duration = Date.now() - startTime;

    const complexityScore = activePromos.reduce((score, p) => {
      let current = 1;
      if (p.rules.minPurchaseAmount) current++;
      if (p.rules.targetCategories) current += p.rules.targetCategories.length;
      return score + current;
    }, 0);

    const invoiceResult: PromotionExecutionResult = {
      success: true,
      subtotal,
      discount: totalDiscount,
      cashback: cashbackAward,
      walletDeduction: walletUsed,
      tax: taxAmount,
      finalTotal: runningTotal,
      rewardPoints: finalPoints,
      appliedPromotions,
      skippedPromotions,
      executionTrace,
      metadata: {
        processingTimeMs: duration,
        evaluatedPromotionCount: activePromos.length,
        appliedPromotionCount: appliedPromotions.length,
        skippedPromotionCount: skippedPromotions.length,
        calculationComplexity: complexityScore,
        repositoryReadCount: repoReadCount,
      },
    };

    if (context.isSimulation) {
      promotionEventBus.emit("SIMULATION_COMPLETED", context.tenantId, { durationMs: duration });
    }

    if (this.hooks.afterCalculation) {
      await this.hooks.afterCalculation({ result: invoiceResult });
    }

    return invoiceResult;
  }

  public async simulateInvoice(
    context: PromotionExecutionContext
  ): Promise<PromotionExecutionResult> {
    const simContext = { ...context, isSimulation: true };
    return this.calculateFinalInvoice(simContext);
  }

  public async validatePromotion(
    promotion: Promotion,
    context: PromotionExecutionContext
  ): Promise<ValidationResult> {
    return ruleRegistry.evaluateAll(promotion, context);
  }

  public async previewPromotion(promotion: Promotion): Promise<string> {
    const minStr = promotion.rules.minPurchaseAmount ? `Min purchase ₹${promotion.rules.minPurchaseAmount}` : "No min amount";
    const limitsStr = promotion.limits.globalUsageLimit ? `Limited to ${promotion.limits.globalUsageLimit} uses` : "Unlimited uses";
    return `[${promotion.category}] ${promotion.name} (${promotion.type} - ${promotion.value} off) - ${minStr} - ${limitsStr}`;
  }

  public async calculateAnalytics(
    timeRange: "today" | "7d" | "30d" | "90d" | "quarter" | "year" | "allTime" | "custom",
    tenantId: string
  ): Promise<PromotionAnalyticsResult> {
    const list = await this.repository.getAll(tenantId);
    const history = await this.repository.getHistory(tenantId);
    
    // Delegate to pluggable registry plugin evaluation loop
    const partialResult = analyticsRegistry.executeAll(list, history, []);
    
    // Complete full default structures mapping
    const fullResult: PromotionAnalyticsResult = {
      kpis: {
        activeCount: list.filter((p) => p.status === "running").length,
        runningCount: list.filter((p) => p.status === "running").length,
        scheduledCount: list.filter((p) => p.status === "scheduled").length,
        expiredCount: list.filter((p) => p.status === "expired").length,
        totalRedemptions: partialResult.kpis?.totalRedemptions || 0,
        redemptionRate: partialResult.kpis?.redemptionRate || 0,
        totalDiscount: partialResult.kpis?.totalDiscount || 0,
        influencedRevenue: partialResult.kpis?.influencedRevenue || 0,
        avgDiscount: partialResult.kpis?.avgDiscount || 0,
        avgOrderValueAfter: partialResult.kpis?.avgOrderValueAfter || 0,
        roiScore: partialResult.kpis?.roiScore || 0,
      },
      charts: {
        couponUsage: list
          .filter((p) => p.isCoupon)
          .map((p) => ({ name: p.code || p.name, value: p.timesRedeemed })),
        campaignPerformance: list.map((p) => ({
          name: p.name,
          revenue: p.timesRedeemed * 1200,
          discount: p.timesRedeemed * p.value,
        })),
        redemptionTrend: [
          { date: "Mon", count: 2 },
          { date: "Tue", count: 4 },
          { date: "Wed", count: 3 },
          { date: "Thu", count: 6 },
        ],
      },
      insights: partialResult.insights || [],
      health: {
        status: partialResult.health?.status || "healthy",
        score: partialResult.health?.score || 100,
        description: partialResult.health?.description || "Performances optimal.",
      },
      topPromotion: list.length > 0 ? list[0] : null,
      lowestPromotion: null,
      unusedCoupons: [],
      expiringCampaigns: [],
    };

    promotionEventBus.emit("ANALYTICS_GENERATED", tenantId, { timeRange });
    return fullResult;
  }

  public async importPromotions(tenantId: string, data: string): Promise<boolean> {
    const success = await this.repository.importJson(tenantId, data);
    if (success) {
      promotionEventBus.emit("PROMOTION_IMPORTED", tenantId, { success });
    }
    return success;
  }

  public async exportPromotions(tenantId: string): Promise<string> {
    const data = await this.repository.exportJson(tenantId);
    promotionEventBus.emit("PROMOTION_EXPORTED", tenantId, { size: data.length });
    return data;
  }

  private createEmptyResult(subtotal: number, start: number, readCount: number): PromotionExecutionResult {
    return {
      success: true,
      subtotal,
      discount: 0,
      cashback: 0,
      walletDeduction: 0,
      tax: 0,
      finalTotal: subtotal,
      rewardPoints: 0,
      appliedPromotions: [],
      skippedPromotions: [],
      executionTrace: [],
      metadata: {
        processingTimeMs: Date.now() - start,
        evaluatedPromotionCount: 0,
        appliedPromotionCount: 0,
        skippedPromotionCount: 0,
        calculationComplexity: 0,
        repositoryReadCount: readCount,
      },
    };
  }
}

export function createPromotionEngine(
  dependencies?: Partial<EngineDependencies>
): PromotionEngine {
  const repository = dependencies?.repository || new LocalPromotionRepository();
  const config = dependencies?.config || PromotionEngineConfig;
  return new PromotionEngine({
    repository,
    config,
  });
}
