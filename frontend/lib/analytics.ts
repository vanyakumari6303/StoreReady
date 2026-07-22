/**
 * StoreReady Unified Analytics Entrypoint — lib/analytics.ts
 *
 * Re-exports all sub-utilities for backward compatibility.
 */

export * from "./analytics/date-utils";
export * from "./analytics/analytics-formatters";
export * from "./analytics/analytics-calculations";
export * from "./analytics/forecast";
export * from "./analytics/analytics-export";
export * from "./analytics/exports";
export * from "./analytics/products";

export {
  getTimeRangeCutoff,
  filterOrdersByTimeRange,
  ORDER_STATUS_COLORS,
  ORDER_STATUS_LABELS,
} from "./analytics/types";

export type {
  RevenueMetrics,
  TrendDataPoint,
  TopProduct,
  CategoryRevenue,
  OrderStatusCount,
  CustomerMetrics,
  AnalyticsData,
} from "./analytics/types";

export { buildRevenueTrend } from "./analytics/revenue";

import { fetchAnalyticsData } from "./analytics/analytics";
export { fetchAnalyticsData };
