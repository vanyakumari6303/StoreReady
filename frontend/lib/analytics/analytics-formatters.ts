/**
 * StoreReady Formatters for Analytics
 */

import { formatCurrency } from "@/lib/utils/currency";

export function formatValue(val: number, type: "currency" | "number" | "percentage"): string {
  if (type === "currency") {
    return formatCurrency(val);
  }
  if (type === "percentage") {
    return `${val.toFixed(1)}%`;
  }
  return val.toLocaleString("en-IN");
}

export function formatShortValue(val: number): string {
  if (val >= 10000000) {
    return `₹${(val / 10000000).toFixed(1)}Cr`;
  }
  if (val >= 100000) {
    return `₹${(val / 100000).toFixed(1)}L`;
  }
  if (val >= 1000) {
    return `₹${(val / 1000).toFixed(1)}k`;
  }
  return `₹${val.toFixed(0)}`;
}
