// ─────────────────────────────────────────────────────────────
// CRM → POS Adapter
// Receives billing receipts data to trigger loyalty points & wallet
// ─────────────────────────────────────────────────────────────

import { ReceiptData } from "@/lib/pos/types";
import { ActivityEventType } from "../types";

export interface PosCrmAdapterResult {
  customerId: string;
  type: ActivityEventType;
  pointsEarned: number;
  walletDeducted: number;
  metadata: Record<string, unknown>;
}

export class PosCrmAdapter {
  /**
   * Maps POS receipt data into CRM activity inputs.
   */
  public mapReceiptToActivity(
    receipt: ReceiptData,
    customerId: string
  ): PosCrmAdapterResult {
    return {
      customerId,
      type: "ORDER_PLACED" as const,
      pointsEarned: Math.floor(receipt.total / 100), // ₹100 = 1 point
      walletDeducted: receipt.payments.find((p) => p.method === "wallet")?.amount || 0,
      metadata: {
        receiptNumber: receipt.receiptNumber,
        invoiceNumber: receipt.invoiceNumber,
        totalAmount: receipt.total,
        itemCount: receipt.items.length,
      },
    };
  }
}
export const posCrmAdapter = new PosCrmAdapter();
