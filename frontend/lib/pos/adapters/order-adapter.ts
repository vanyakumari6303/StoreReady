// ─────────────────────────────────────────────────────────────
// POS → Orders CRM Adapter
// Creates sales orders after successful checkout transactions
// ─────────────────────────────────────────────────────────────

import { SalesOrder } from "@/types/api";
import { PosTransactionContext, PosCheckoutResult } from "../types";

export interface OrderAdapterResult {
  success: boolean;
  order?: SalesOrder;
  errorMessage?: string;
}

export class PosOrderAdapter {
  /**
   * Maps POS transaction data and creates a new SalesOrder.
   *
   * In client-side execution, this creates a local schema model and triggers
   * orders list listeners.
   */
  public async createSalesOrder(
    context: PosTransactionContext,
    result: Partial<PosCheckoutResult>,
    createOrderFn: (order: Partial<SalesOrder>) => Promise<SalesOrder>
  ): Promise<OrderAdapterResult> {
    try {
      const orderPayload: Partial<SalesOrder> = {
        tenant_id: context.tenantId,
        customer_id: context.customer?.id || "guest",
        status: "completed",
        subtotal_amount: result.subtotal || 0,
        tax_amount: result.taxAmount || 0,
        discount_amount: result.discountAmount || 0,
        total_amount: result.finalTotal || 0,
        order_number: result.invoiceNumber || `SO-${Date.now()}`,
        completed_at: new Date().toISOString(),
        items: context.cart.map((item) => ({
          id: `item_${Math.random().toString(36).substring(2, 7)}`,
          sales_order_id: "",
          product_id: item.productId,
          quantity: item.quantity,
          unit_price: item.unitPrice,
        })),
      };

      const created = await createOrderFn(orderPayload);
      return {
        success: true,
        order: created,
      };
    } catch (e: unknown) {
      return {
        success: false,
        errorMessage: e instanceof Error ? e.message : "Failed to create sales order.",
      };
    }
  }
}
export const posOrderAdapter = new PosOrderAdapter();
