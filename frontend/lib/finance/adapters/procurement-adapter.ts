// ─────────────────────────────────────────────────────────────
// Finance → Procurement Adapter
// Translates supplier receipts into balanced double-entry lines
// ─────────────────────────────────────────────────────────────

import { JournalLine } from "../types";

export interface ProcurementFinanceContext {
  narration: string;
  referenceId: string;
  lines: JournalLine[];
}

export class ProcurementFinanceAdapter {
  /**
   * Translates a completed GRN into balanced GL journal postings.
   * Debits Stock/Inventory Asset (1300) and Credits Accounts Payable (2100).
   */
  public mapGoodsReceipt(
    grnId: string,
    netAmount: number,
    supplierName: string
  ): ProcurementFinanceContext {
    return {
      narration: `Procurement GRN stock inflow: ${grnId} from ${supplierName}`,
      referenceId: grnId,
      lines: [
        { accountId: "acc_inventory_asset", amount: netAmount }, // Debit Stock Asset
        { accountId: "acc_payables", amount: -netAmount },        // Credit AP Liability
      ],
    };
  }
}
export const procurementFinanceAdapter = new ProcurementFinanceAdapter();
