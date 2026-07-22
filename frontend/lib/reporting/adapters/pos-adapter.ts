// ─────────────────────────────────────────────────────────────
// Reporting → POS Adapter
// Retrieves POS terminals cashier totals summaries
// ─────────────────────────────────────────────────────────────

import { PosSession } from "@/lib/pos/types";

export interface PosReportMetrics {
  totalSales: number;
  salesCount: number;
}

export class PosReportAdapter {
  /**
   * Aggregates cashier shift totals.
   */
  public summarizePos(sessions: PosSession[]): PosReportMetrics {
    const totalSales = sessions.reduce((sum, s) => sum + s.totalSales, 0);
    const salesCount = sessions.reduce((sum, s) => sum + s.salesCount, 0);

    return {
      totalSales,
      salesCount,
    };
  }
}
export const posReportAdapter = new PosReportAdapter();
