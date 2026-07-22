// ─────────────────────────────────────────────────────────────
// Finance → CRM Adapter
// Translates customer wallet/loyalty liabilities into balanced lines
// ─────────────────────────────────────────────────────────────

import { JournalLine } from "../types";

export interface CrmFinanceContext {
  narration: string;
  referenceId: string;
  lines: JournalLine[];
}

export class CrmFinanceAdapter {
  /**
   * Translates client wallet credits into balanced GL accounts lines.
   * Debits Promotional/Marketing Expense (5200) and Credits Loyalty/Wallet Liability (2200).
   */
  public mapWalletCredit(
    customerId: string,
    amount: number,
    reason: string
  ): CrmFinanceContext {
    return {
      narration: `CRM Wallet Credit for customer: ${customerId} due to ${reason}`,
      referenceId: customerId,
      lines: [
        { accountId: "acc_promotional_expense", amount: amount }, // Debit Promo Expense
        { accountId: "acc_wallet_liability", amount: -amount },    // Credit Wallet Liability
      ],
    };
  }
}
export const crmFinanceAdapter = new CrmFinanceAdapter();
