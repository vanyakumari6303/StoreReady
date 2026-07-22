import { Promotion, PromotionHistory, PromotionAnalyticsResult } from "../../types";
import { SalesOrder } from "@/types/api";

export interface IAnalyticsPlugin {
  calculate(
    current: Partial<PromotionAnalyticsResult>,
    promotions: Promotion[],
    history: PromotionHistory[],
    allOrders: SalesOrder[]
  ): void;
}

export class RedemptionPlugin implements IAnalyticsPlugin {
  public calculate(
    current: Partial<PromotionAnalyticsResult>,
    promotions: Promotion[],
    history: PromotionHistory[]
  ): void {
    const redemptions = history.filter((h) => h.action === "REDEEMED");
    const failedAttempts = history.filter((h) => h.action === "FAILED");
    
    const totalRedemptions = redemptions.length;
    const redemptionRate = promotions.length > 0 ? Math.round((totalRedemptions / promotions.length) * 100) : 0;
    
    const totalDiscount = redemptions.reduce((sum, r) => {
      const match = r.details.match(/₹([\d.]+)/);
      return sum + (match ? parseFloat(match[1]) : 0);
    }, 0);

    if (!current.kpis) current.kpis = {} as PromotionAnalyticsResult["kpis"];
    current.kpis!.totalRedemptions = totalRedemptions;
    current.kpis!.redemptionRate = redemptionRate;
    current.kpis!.totalDiscount = totalDiscount;
    current.kpis!.avgDiscount = totalRedemptions > 0 ? totalDiscount / totalRedemptions : 0;
  }
}

export class RevenuePlugin implements IAnalyticsPlugin {
  public calculate(
    current: Partial<PromotionAnalyticsResult>,
    promotions: Promotion[],
    history: PromotionHistory[],
    allOrders: SalesOrder[]
  ): void {
    const completedOrders = allOrders.filter((o) =>
      ["completed", "delivered"].includes(o.status?.toLowerCase())
    );
    const totalSales = completedOrders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
    const avgOrderValueAfter = completedOrders.length > 0 ? totalSales / completedOrders.length : 0;

    const influencedRevenue = completedOrders
      .filter((o) => o.discount_amount > 0 || (o as SalesOrder & { coupon_code?: string }).coupon_code)
      .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);

    if (!current.kpis) current.kpis = {} as PromotionAnalyticsResult["kpis"];
    current.kpis!.influencedRevenue = influencedRevenue;
    current.kpis!.avgOrderValueAfter = avgOrderValueAfter;
  }
}

export class ROIPlugin implements IAnalyticsPlugin {
  public calculate(
    current: Partial<PromotionAnalyticsResult>
  ): void {
    const totalDiscount = current.kpis?.totalDiscount || 0;
    const influencedRevenue = current.kpis?.influencedRevenue || 0;
    const roiScore = totalDiscount > 0 ? Math.round((influencedRevenue / totalDiscount) * 10) : 10;

    if (!current.kpis) current.kpis = {} as PromotionAnalyticsResult["kpis"];
    current.kpis!.roiScore = roiScore;
  }
}

export class ReachPlugin implements IAnalyticsPlugin {
  public calculate(
    current: Partial<PromotionAnalyticsResult>
  ): void {
    // Simulated customer reach index parameters
    const totalRedemptions = current.kpis?.totalRedemptions || 0;
    const reachScore = totalRedemptions > 0 ? Math.min(100, totalRedemptions * 5) : 35;
    
    // Add internal transient holder for the health aggregator
    (current as Partial<PromotionAnalyticsResult> & { reachScore?: number }).reachScore = reachScore;
  }
}

export class HealthPlugin implements IAnalyticsPlugin {
  public calculate(
    current: Partial<PromotionAnalyticsResult>,
    promotions: Promotion[],
    history: PromotionHistory[]
  ): void {
    const redemptionRate = current.kpis?.redemptionRate || 0;
    const roiScore = current.kpis?.roiScore || 0;
    const reachScore = (current as Partial<PromotionAnalyticsResult> & { reachScore?: number }).reachScore || 35;
    
    const redemptions = history.filter((h) => h.action === "REDEEMED");
    const failedAttempts = history.filter((h) => h.action === "FAILED");
    const conversionScore = redemptions.length + failedAttempts.length > 0
      ? Math.round((redemptions.length / (redemptions.length + failedAttempts.length)) * 100)
      : 100;

    const activityScore = redemptions.length > 0 ? 80 : 20;

    const rawScore =
      (redemptionRate * 0.3) +
      (conversionScore * 0.25) +
      (roiScore * 0.2) +
      (reachScore * 0.15) +
      (activityScore * 0.1);
    const healthScore = Math.min(100, Math.max(0, Math.round(rawScore)));

    let healthStatus: "healthy" | "warning" | "poor" = "healthy";
    let healthDesc = "Campaign conversions are performing optimally.";
    if (healthScore < 40) {
      healthStatus = "poor";
      healthDesc = "Campaign ROI and redemption levels are critically low.";
    } else if (healthScore < 75) {
      healthStatus = "warning";
      healthDesc = "Redemption rate shows moderate levels of consumer friction.";
    }

    current.health = {
      status: healthStatus,
      score: healthScore,
      description: healthDesc,
    };
  }
}

export class InsightPlugin implements IAnalyticsPlugin {
  public calculate(
    current: Partial<PromotionAnalyticsResult>,
    promotions: Promotion[]
  ): void {
    const insights: string[] = [];
    const totalRedemptions = current.kpis?.totalRedemptions || 0;
    const influencedRevenue = current.kpis?.influencedRevenue || 0;
    const roiScore = current.kpis?.roiScore || 0;

    if (totalRedemptions > 0) {
      insights.push(`Campaigns generated ₹${influencedRevenue} in influenced sales.`);
      insights.push(`Average ROI stands at ${roiScore / 10}x return on promotional discount expenditures.`);
    } else {
      insights.push("No checkouts have applied any active coupon codes yet.");
    }

    const unusedCoupons = promotions
      .filter((p) => p.isCoupon && p.timesRedeemed === 0 && p.code)
      .map((p) => p.code as string);

    if (unusedCoupons.length > 0) {
      insights.push(`${unusedCoupons.length} active coupons (like ${unusedCoupons[0]}) have never been redeemed.`);
    }

    current.insights = insights;
  }
}

class AnalyticsPluginRegistry {
  private plugins: IAnalyticsPlugin[] = [];

  constructor() {
    this.register(new RedemptionPlugin());
    this.register(new RevenuePlugin());
    this.register(new ROIPlugin());
    this.register(new ReachPlugin());
    this.register(new HealthPlugin());
    this.register(new InsightPlugin());
  }

  public register(plugin: IAnalyticsPlugin) {
    this.plugins.push(plugin);
  }

  public executeAll(
    promotions: Promotion[],
    history: PromotionHistory[],
    allOrders: SalesOrder[]
  ): Partial<PromotionAnalyticsResult> {
    const result: Partial<PromotionAnalyticsResult> = {};
    this.plugins.forEach((p) => p.calculate(result, promotions, history, allOrders));
    return result;
  }
}

export const analyticsRegistry = new AnalyticsPluginRegistry();
export { AnalyticsPluginRegistry };
