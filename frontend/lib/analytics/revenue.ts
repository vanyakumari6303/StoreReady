/**
 * StoreReady Analytics — Revenue Calculations
 *
 * All revenue-related aggregation logic is isolated here.
 * Operates on pre-fetched SalesOrder arrays (no API calls).
 */

import { SalesOrder } from "@/types/api";
import {
  RevenueMetrics,
  TrendDataPoint,
  COMPLETED_STATUSES,
  filterOrdersByTimeRange,
  AnalyticsTimeRange,
} from "./types";

/**
 * Returns orders whose status qualifies as "completed" for revenue counting.
 * Includes both backend-completed statuses.
 */
export function getCompletedOrders(orders: SalesOrder[]): SalesOrder[] {
  return orders.filter((o) => COMPLETED_STATUSES.has(o.status));
}

/**
 * Calculate the four core revenue KPI metrics for a set of orders.
 * - totalRevenue: sum of total_amount for completed/delivered orders
 * - revenueThisMonth: sum of total_amount for orders in the current calendar month
 * - totalOrders: count of completed/delivered orders
 * - averageOrderValue: totalRevenue / totalOrders (0 if none)
 */
export function calculateRevenueMetrics(
  filteredOrders: SalesOrder[],
  allOrders: SalesOrder[]
): RevenueMetrics {
  const completedFiltered = getCompletedOrders(filteredOrders);
  const totalRevenue = completedFiltered.reduce(
    (sum, o) => sum + Number(o.total_amount),
    0
  );
  const totalOrders = completedFiltered.length;
  const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  // Revenue this month always uses all orders (independent of time filter)
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const revenueThisMonth = getCompletedOrders(allOrders)
    .filter((o) => new Date(o.created_at) >= monthStart)
    .reduce((sum, o) => sum + Number(o.total_amount), 0);

  return { totalRevenue, revenueThisMonth, totalOrders, averageOrderValue };
}

/**
 * Build daily trend data for a given time range.
 * Groups completed orders by calendar day.
 * For "allTime" or "90d" it groups by week or month to keep the chart readable.
 */
export function buildRevenueTrend(
  orders: SalesOrder[],
  range: AnalyticsTimeRange
): TrendDataPoint[] {
  const filtered = filterOrdersByTimeRange(orders, range);
  const completed = getCompletedOrders(filtered);

  // Decide granularity
  const byMonth = range === "allTime" || range === "90d";

  const buckets = new Map<string, { revenue: number; orders: number; date: string }>();

  completed.forEach((o) => {
    const d = new Date(o.created_at);
    let key: string;
    let label: string;

    if (byMonth) {
      key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      label = d.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
    } else {
      key = d.toISOString().slice(0, 10); // YYYY-MM-DD
      label = d.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
    }

    const existing = buckets.get(key) ?? { revenue: 0, orders: 0, date: key };
    existing.revenue += Number(o.total_amount);
    existing.orders += 1;
    buckets.set(key, existing);
  });

  // Fill in zero-valued days for day-level granularity (7d / 30d / thisMonth)
  if (!byMonth) {
    const cutoff = (() => {
      const now = new Date();
      if (range === "7d") {
        const d = new Date(now); d.setDate(d.getDate() - 6); return d;
      }
      if (range === "30d") {
        const d = new Date(now); d.setDate(d.getDate() - 29); return d;
      }
      if (range === "thisMonth") {
        return new Date(now.getFullYear(), now.getMonth(), 1);
      }
      return new Date(now);
    })();

    const end = new Date();
    const cursor = new Date(cutoff);
    while (cursor <= end) {
      const key = cursor.toISOString().slice(0, 10);
      if (!buckets.has(key)) {
        const label = cursor.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
        buckets.set(key, { revenue: 0, orders: 0, date: key });
        // also need the label — patch below
        const entry = buckets.get(key)!;
        // store label in a separate pass to avoid referencing stale
        buckets.set(key, { ...entry });
      }
      cursor.setDate(cursor.getDate() + 1);
    }
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, v]) => {
      const d = byMonth
        ? new Date(key + "-01")
        : new Date(key);
      return {
        label: byMonth
          ? d.toLocaleDateString("en-IN", { month: "short", year: "numeric" })
          : d.toLocaleDateString("en-IN", { month: "short", day: "numeric" }),
        date: key,
        revenue: v.revenue,
        orders: v.orders,
      };
    });
}
