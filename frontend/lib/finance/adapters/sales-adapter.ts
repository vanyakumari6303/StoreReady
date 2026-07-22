// ─────────────────────────────────────────────────────────────
// Finance → Sales Adapter
// Translates sales orders events into balanced double-entry lines
// ─────────────────────────────────────────────────────────────

import { SalesOrder } from "@/types/api";
import { JournalLine } from "../types";

export interface SalesFinanceContext {
  narration: string;
  referenceId: string;
  lines: JournalLine[];
}

export class SalesFinanceAdapter {
  /**
   * Translates a Sales Order to balanced GL journal postings.
   * Debits Accounts Receivable (1200) and Credits Sales Revenue (4000).
   */
  public mapSalesOrder(order: SalesOrder): SalesFinanceContext {
    const total = Number(order.total_amount || 0);
    return {
      narration: `Sales Order billing: ${order.id}`,
      referenceId: order.id,
      lines: [
        { accountId: "acc_receivables", amount: total },   // Debit Receivables
        { accountId: "acc_sales_revenue", amount: -total }, // Credit Revenue
      ],
    };
  }
}
export const salesFinanceAdapter = new SalesFinanceAdapter();
