// ─────────────────────────────────────────────────────────────
// Reporting → Sales Adapter
// Retrieves sales orders totals for BI dashboards
// ─────────────────────────────────────────────────────────────

import { SalesOrder } from "@/types/api";

export interface SalesReportMetrics {
  revenue: number;
  ordersCount: number;
  averageOrderValue: number;
}

export class SalesReportAdapter {
  /**
   * Aggregates completed sales order list into KPI metrics.
   */
  public summarizeSales(orders: SalesOrder[]): SalesReportMetrics {
    const completed = orders.filter((o) => ["completed", "delivered"].includes(o.status.toLowerCase()));
    const revenue = completed.reduce((sum, o) => sum + (o.total_amount || 0), 0);
    const ordersCount = completed.length;

    return {
      revenue,
      ordersCount,
      averageOrderValue: ordersCount > 0 ? revenue / ordersCount : 0,
    };
  }
}
export const salesReportAdapter = new SalesReportAdapter();
