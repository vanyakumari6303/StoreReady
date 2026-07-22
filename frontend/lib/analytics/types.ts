/**
 * StoreReady Analytics — Shared Types & Interfaces
 *
 * Centralizes the AnalyticsTimeRange type and all derived analytics
 * data structures used across the analytics module.
 */

import { SalesOrder, Product, Customer } from "@/types/api";

// ── Time Range ─────────────────────────────────────────────────────────────
export type AnalyticsTimeRange = "7d" | "30d" | "90d" | "thisMonth" | "allTime";

export interface TimeRangeOption {
  value: AnalyticsTimeRange;
  label: string;
}

export const TIME_RANGE_OPTIONS: TimeRangeOption[] = [
  { value: "7d", label: "Last 7 Days" },
  { value: "30d", label: "Last 30 Days" },
  { value: "90d", label: "Last 90 Days" },
  { value: "thisMonth", label: "This Month" },
  { value: "allTime", label: "All Time" },
];

/**
 * Returns the cutoff Date for a given time range.
 * Returns null for "allTime" (no filtering).
 */
export function getTimeRangeCutoff(range: AnalyticsTimeRange): Date | null {
  const now = new Date();
  switch (range) {
    case "7d": {
      const d = new Date(now);
      d.setDate(d.getDate() - 7);
      return d;
    }
    case "30d": {
      const d = new Date(now);
      d.setDate(d.getDate() - 30);
      return d;
    }
    case "90d": {
      const d = new Date(now);
      d.setDate(d.getDate() - 90);
      return d;
    }
    case "thisMonth": {
      const d = new Date(now.getFullYear(), now.getMonth(), 1);
      return d;
    }
    case "allTime":
      return null;
  }
}

/**
 * Filter orders by the given time range based on created_at.
 */
export function filterOrdersByTimeRange(
  orders: SalesOrder[],
  range: AnalyticsTimeRange
): SalesOrder[] {
  const cutoff = getTimeRangeCutoff(range);
  if (!cutoff) return orders;
  return orders.filter((o) => new Date(o.created_at) >= cutoff);
}

// ── Revenue ────────────────────────────────────────────────────────────────
export interface RevenueMetrics {
  totalRevenue: number;
  revenueThisMonth: number;
  totalOrders: number;
  averageOrderValue: number;
}

export interface TrendDataPoint {
  label: string;         // e.g. "Jun 19" or "Jun 2026"
  date: string;          // ISO date string for sorting
  revenue: number;
  orders: number;
}

// ── Products ───────────────────────────────────────────────────────────────
export interface TopProduct {
  product_id: string;
  product_name: string;
  units_sold: number;
  revenue: number;
  avg_order_value: number;
}

export interface CategoryRevenue {
  category: string;
  revenue: number;
  units: number;
  percentage: number;
}

// ── Orders ─────────────────────────────────────────────────────────────────
export interface OrderStatusCount {
  status: string;
  count: number;
  percentage: number;
  color: string;
}

export const ORDER_STATUS_COLORS: Record<string, string> = {
  pending:         "#ECC94B",
  pending_payment: "#F6AD55",
  processing:      "#8CC0EB",
  packed:          "#BFDDF0",
  shipped:         "#9AB17A",
  delivered:       "#68A353",
  completed:       "#48BB78",
  cancelled:       "#FC8181",
  refunded:        "#FEB2B2",
};

export const ORDER_STATUS_LABELS: Record<string, string> = {
  pending:         "Pending",
  pending_payment: "Pending Payment",
  processing:      "Processing",
  packed:          "Packed",
  shipped:         "Shipped",
  delivered:       "Delivered",
  completed:       "Completed",
  cancelled:       "Cancelled",
  refunded:        "Refunded",
};

// ── Customers ──────────────────────────────────────────────────────────────
export interface CustomerMetrics {
  totalCustomers: number;
  activeCustomers: number;
  repeatCustomers: number;
  avgOrdersPerCustomer: number;
  newCustomersThisMonth: number;
}

// ── Aggregate ──────────────────────────────────────────────────────────────
export interface AnalyticsData {
  orders: SalesOrder[];
  products: Product[];
  customers: Customer[];
}

export const COMPLETED_STATUSES = new Set(["completed", "delivered"]);
