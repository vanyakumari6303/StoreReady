// ─────────────────────────────────────────────────────────────
// Finance → POS Adapter
// Translates POS terminals billing receipts into balanced GL lines
// ─────────────────────────────────────────────────────────────

import { ReceiptData } from "@/lib/pos/types";
import { JournalLine } from "../types";

export interface PosFinanceContext {
  narration: string;
  referenceId: string;
  lines: JournalLine[];
}

export class PosFinanceAdapter {
  /**
   * Translates POS checkout receipts into double-entry accounting lines.
   * Debits Cash Register (1000) and Credits Sales Revenue (4000).
   */
  public mapReceipt(receipt: ReceiptData): PosFinanceContext {
    return {
      narration: `POS Billing cash transaction: ${receipt.receiptNumber}`,
      referenceId: receipt.receiptNumber,
      lines: [
        { accountId: "acc_cash_register", amount: receipt.total },  // Debit Cash
        { accountId: "acc_sales_revenue", amount: -receipt.total }, // Credit Sales Revenue
      ],
    };
  }
}
export const posFinanceAdapter = new PosFinanceAdapter();
