// ─────────────────────────────────────────────────────────────
// Reporting → Procurement Adapter
// Retrieves supplier purchase order volumes
// ─────────────────────────────────────────────────────────────

import { PurchaseOrder } from "@/lib/procurement/types";

export interface ProcurementReportMetrics {
  totalSpend: number;
  ordersCount: number;
}

export class ProcurementReportAdapter {
  /**
   * Aggregates purchase receipts details.
   */
  public summarizeProcurement(purchaseOrders: PurchaseOrder[]): ProcurementReportMetrics {
    const completed = purchaseOrders.filter((po) => (po.status as string) === "completed" || po.status === "received");
    const totalSpend = completed.reduce((sum, po) => sum + (po.totalAmount || 0), 0);

    return {
      totalSpend,
      ordersCount: completed.length,
    };
  }
}
export const procurementReportAdapter = new ProcurementReportAdapter();
