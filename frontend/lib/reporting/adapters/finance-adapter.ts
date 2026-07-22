// ─────────────────────────────────────────────────────────────
// Reporting → Finance Adapter
// Retrieves liquidity ratios and general ledger summaries
// ─────────────────────────────────────────────────────────────

import { TrialBalance } from "@/lib/finance/types";

export interface FinanceReportMetrics {
  totalDebits: number;
  totalCredits: number;
  workingCapital: number;
}

export class FinanceReportAdapter {
  /**
   * Translates Trial Balance aggregates.
   */
  public summarizeFinance(trial: TrialBalance, workingCapital: number): FinanceReportMetrics {
    return {
      totalDebits: trial.totalDebit,
      totalCredits: trial.totalCredit,
      workingCapital,
    };
  }
}
export const financeReportAdapter = new FinanceReportAdapter();
