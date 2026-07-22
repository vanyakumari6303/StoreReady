// ─────────────────────────────────────────────────────────────
// Finance → Inventory Adapter
// Translates stock shrinkage and write-offs into balanced lines
// ─────────────────────────────────────────────────────────────

import { JournalLine } from "../types";

export interface InventoryFinanceContext {
  narration: string;
  referenceId: string;
  lines: JournalLine[];
}

export class InventoryFinanceAdapter {
  /**
   * Translates stock write-off logs to general ledger lines.
   * Debits Stock Loss/Shrinkage Expense (5100) and Credits Inventory Asset (1300).
   */
  public mapStockShrinkage(
    adjustmentId: string,
    lostValue: number,
    reason: string
  ): InventoryFinanceContext {
    return {
      narration: `Stock write-off: ${adjustmentId} due to ${reason}`,
      referenceId: adjustmentId,
      lines: [
        { accountId: "acc_shrinkage_expense", amount: lostValue }, // Debit Shrinkage Expense
        { accountId: "acc_inventory_asset", amount: -lostValue },    // Credit Inventory Asset
      ],
    };
  }
}
export const inventoryFinanceAdapter = new InventoryFinanceAdapter();
