// ─────────────────────────────────────────────────────────────
// Bank & Cash Ledger Reconciliation
// Matches internal transactions to external statement events
// ─────────────────────────────────────────────────────────────

export interface ReconciliationMatchResult {
  matched: boolean;
  score: number; // 0-100 match confidence rating
}

export class ReconciliationEngine {
  /**
   * Matches internal ledger cash amounts with statement records.
   */
  public matchTransaction(
    ledgerAmount: number,
    statementAmount: number,
    ledgerDate: string,
    statementDate: string
  ): ReconciliationMatchResult {
    const amountMatch = Math.abs(ledgerAmount) === Math.abs(statementAmount);
    
    const dateDiff = Math.abs(new Date(ledgerDate).getTime() - new Date(statementDate).getTime());
    const days = dateDiff / (1000 * 60 * 60 * 24);
    const dateMatch = days <= 3; // within 3 days

    let score = 0;
    if (amountMatch) score += 70;
    if (dateMatch && amountMatch) score += 30;

    return {
      matched: score >= 70,
      score,
    };
  }
}
export const reconciliationEngine = new ReconciliationEngine();
