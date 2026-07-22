/**
 * StoreReady Analytics Forecasting Utility — lib/analytics/forecast.ts
 *
 * Forecasts next-week/next-month revenue using client-side linear least-squares regression.
 * Includes inventory depletion speeds and the required statistical disclaimer.
 */

import { SalesOrder, Product } from "@/types/api";
import { COMPLETED_STATUSES } from "./analytics-calculations";

export const FORECAST_DISCLAIMER =
  "Forecasts are heuristic estimates based on historical trends and are not intended to provide financial predictions.";

export interface ForecastResults {
  next7DaysRevenue: number;
  next30DaysRevenue: number;
  expectedOrders7Days: number;
  expectedOrders30Days: number;
  depletionDays: { name: string; daysRemaining: number }[];
  historyPoints: { date: string; revenue: number; orders: number }[];
  predictionPoints: { date: string; revenue: number; upperConfidence: number; lowerConfidence: number }[];
}

export function calculateForecast(
  orders: SalesOrder[],
  products: Product[]
): ForecastResults {
  const completed = orders.filter((o) => COMPLETED_STATUSES.has(o.status.toLowerCase()));

  // 1. Group sales by calendar day (last 30 days of activity)
  const now = new Date();
  const startLimit = new Date(now.getTime() - (30 * 24 * 60 * 60 * 1000));
  const dailyMap = new Map<string, { revenue: number; orders: number }>();

  // Fill in all 30 days so the slope is correct
  for (let i = 0; i < 30; i++) {
    const d = new Date(startLimit.getTime() + (i * 24 * 60 * 60 * 1000));
    dailyMap.set(d.toISOString().slice(0, 10), { revenue: 0, orders: 0 });
  }

  completed.forEach((o) => {
    const key = o.created_at.slice(0, 10);
    if (dailyMap.has(key)) {
      const existing = dailyMap.get(key)!;
      existing.revenue += Number(o.total_amount || 0);
      existing.orders += 1;
    }
  });

  const dailyPoints = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, val]) => ({
      date,
      revenue: val.revenue,
      orders: val.orders,
    }));

  // 2. Perform Least-Squares Linear Regression
  const n = dailyPoints.length;
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  let sumYOrd = 0;
  let sumXYOrd = 0;

  dailyPoints.forEach((pt, idx) => {
    const x = idx;
    const y = pt.revenue;
    const yOrd = pt.orders;

    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumXX += x * x;
    sumYOrd += yOrd;
    sumXYOrd += x * yOrd;
  });

  const denominator = n * sumXX - sumX * sumX;
  const slopeRev = denominator !== 0 ? (n * sumXY - sumX * sumY) / denominator : 0;
  const interceptRev = (sumY - slopeRev * sumX) / n;

  const slopeOrd = denominator !== 0 ? (n * sumXYOrd - sumX * sumYOrd) / denominator : 0;
  const interceptOrd = (sumYOrd - slopeOrd * sumX) / n;

  // 3. Project next 7 days and 30 days
  let next7DaysRevenue = 0;
  let next30DaysRevenue = 0;
  let expectedOrders7Days = 0;
  let expectedOrders30Days = 0;

  const predictionPoints: ForecastResults["predictionPoints"] = [];

  // Generate 15 days forecast for chart visualization
  for (let i = 0; i < 30; i++) {
    const xFuture = n + i;
    const predRev = Math.max(slopeRev * xFuture + interceptRev, 0);
    const predOrd = Math.max(slopeOrd * xFuture + interceptOrd, 0);

    if (i < 7) {
      next7DaysRevenue += predRev;
      expectedOrders7Days += predOrd;
    }
    next30DaysRevenue += predRev;
    expectedOrders30Days += predOrd;

    // Build prediction points with confidence areas (e.g. ±15%)
    const date = new Date(now.getTime() + ((i + 1) * 24 * 60 * 60 * 1000));
    predictionPoints.push({
      date: date.toISOString().slice(0, 10),
      revenue: predRev,
      upperConfidence: predRev * 1.25,
      lowerConfidence: Math.max(predRev * 0.75, 0),
    });
  }

  // 4. Calculate inventory consumption (depletion days remaining)
  const productSoldMap = new Map<string, number>();
  completed.forEach((o) => {
    o.items?.forEach((item) => {
      productSoldMap.set(item.product_id, (productSoldMap.get(item.product_id) ?? 0) + item.quantity);
    });
  });

  // Calculate consumption speeds (average units sold per day in the last 30 days)
  const depletionDays = products
    .filter((p) => p.stock_quantity > 0)
    .map((p) => {
      const totalSold = productSoldMap.get(p.id) ?? 0;
      const velocity = totalSold / 30; // units/day
      const daysRemaining = velocity > 0 ? Math.round(p.stock_quantity / velocity) : 999;
      return { name: p.name, daysRemaining };
    })
    .filter((item) => item.daysRemaining < 999)
    .sort((a, b) => a.daysRemaining - b.daysRemaining)
    .slice(0, 5);

  return {
    next7DaysRevenue,
    next30DaysRevenue,
    expectedOrders7Days: Math.round(expectedOrders7Days),
    expectedOrders30Days: Math.round(expectedOrders30Days),
    depletionDays,
    historyPoints: dailyPoints,
    predictionPoints,
  };
}
