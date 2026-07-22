// ─────────────────────────────────────────────────────────────
// Finance → Promotions Adapter
// Translates discount promotions and supplier rebates to GL entries
// ─────────────────────────────────────────────────────────────

import { JournalLine } from "../types";

export interface PromotionsFinanceContext {
  narration: string;
  referenceId: string;
  lines: JournalLine[];
}

export class PromotionsFinanceAdapter {
  /**
   * Translates discount promotions coupon codes to GL lines.
   * Debits Discount Expense (5300) and Credits Accounts Receivable (1200).
   */
  public mapDiscountExpense(
    promoId: string,
    discountValue: number
  ): PromotionsFinanceContext {
    return {
      narration: `Discount Promo Coupon applied: ${promoId}`,
      referenceId: promoId,
      lines: [
        { accountId: "acc_discount_expense", amount: discountValue }, // Debit Discount Expense
        { accountId: "acc_receivables", amount: -discountValue },        // Credit Receivables/Offset
      ],
    };
  }
}
export const promotionsFinanceAdapter = new PromotionsFinanceAdapter();
