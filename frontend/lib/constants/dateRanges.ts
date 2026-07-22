/**
 * StoreReady Date & Time Period Constants
 */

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
