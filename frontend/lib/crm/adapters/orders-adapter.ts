// ─────────────────────────────────────────────────────────────
// CRM → Orders Adapter
// Fetches client purchases history stats from the SalesOrders database
// ─────────────────────────────────────────────────────────────

import { SalesOrder } from "@/types/api";

export interface OrdersSummaryResult {
  totalOrders: number;
  totalSpend: number;
  lastOrderDate?: string;
  orderFrequencies: number;
}

export class CrmOrdersAdapter {
  /**
   * Translates client orders history list into RFM metrics variables.
   */
  public summarizeOrders(
    orders: SalesOrder[],
    customerId: string
  ): OrdersSummaryResult {
    const customerOrders = orders
      .filter((o) => o.customer_id === customerId && o.status === "completed")
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    const totalOrders = customerOrders.length;
    const totalSpend = customerOrders.reduce((sum, o) => sum + (o.total_amount || 0), 0);
    const lastOrderDate = customerOrders[0]?.created_at;

    return {
      totalOrders,
      totalSpend,
      lastOrderDate,
      orderFrequencies: totalOrders,
    };
  }
}
export const crmOrdersAdapter = new CrmOrdersAdapter();
