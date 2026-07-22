/**
 * StoreReady Analytics — Main Data Fetcher & Orchestrator
 *
 * Fetches all required raw data concurrently and re-exports
 * the calculation helpers for convenience.
 */

import { fetchSalesOrders } from "@/lib/api/orders";
import { fetchProducts } from "@/lib/api/inventory";
import { fetchCustomers } from "@/lib/api/customers";
import { AnalyticsData } from "./types";

export * from "./types";
export * from "./revenue";
export * from "./products";
export * from "./customers";
export * from "./exports";

/**
 * Fetch all raw analytics data sources concurrently.
 * Returns the full unfiltered datasets; filtering is applied downstream
 * per widget so each can react to AnalyticsTimeRange changes.
 */
export async function fetchAnalyticsData(): Promise<AnalyticsData> {
  const [orders, products, customers] = await Promise.all([
    fetchSalesOrders(),
    fetchProducts(),
    fetchCustomers(),
  ]);

  return { orders, products, customers };
}
