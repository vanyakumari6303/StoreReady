// ─────────────────────────────────────────────────────────────
// CRM → Analytics Adapter
// Exposes customer health scores and CLV metrics to BI dashboards
// ─────────────────────────────────────────────────────────────

import { CustomerCLV } from "../types";

export interface AnalyticsCrmPayload {
  customerId: string;
  lifetimeValue: number;
  ordersCount: number;
  healthScore: number;
  averageBasketValue: number;
}

/**
 * Maps Customer CLV data for dashboard ingestion.
 */
export function mapCLVToAnalytics(clv: CustomerCLV): AnalyticsCrmPayload {
  return {
    customerId: clv.customerId,
    lifetimeValue: clv.totalRevenue,
    ordersCount: clv.totalOrders,
    healthScore: clv.healthScore,
    averageBasketValue: clv.averageOrderValue,
  };
}
