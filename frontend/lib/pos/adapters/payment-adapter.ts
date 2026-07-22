// ─────────────────────────────────────────────────────────────
// POS → Payments Adapter
// Standardizes payment gateway updates (Cash, Card, UPI, Wallet, Razorpay)
// ─────────────────────────────────────────────────────────────

import { PaymentRequest } from "../types";

export interface PaymentAdapterResult {
  success: boolean;
  transactionReference?: string;
  errorMessage?: string;
  razorpayOrderId?: string;
  razorpayKeyId?: string;
}

export class PosPaymentAdapter {
  /**
   * Processes the payment requests against external gateway simulation logic.
   */
  public async processPayment(
    payment: PaymentRequest,
    isSimulation: boolean = false
  ): Promise<PaymentAdapterResult> {
    if (isSimulation) {
      return { success: true, transactionReference: `sim_ref_${Math.random().toString(36).substring(2, 9).toUpperCase()}` };
    }

    if (payment.amount <= 0) {
      return { success: false, errorMessage: "Payment amount must be greater than zero." };
    }

    // Cash transactions always succeed immediately
    if (payment.method === "cash") {
      return { success: true, transactionReference: "CASH_TRANSACTION" };
    }

    // UPI / Card validations
    if (payment.method === "card" || payment.method === "upi") {
      const reference = payment.transactionReference || `TXN_${Date.now()}_${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
      return { success: true, transactionReference: reference };
    }

    // Wallet deductions
    if (payment.method === "wallet") {
      return { success: true, transactionReference: "WALLET_DEDUCTION" };
    }

    // Razorpay payment - creates order and returns order details for frontend
    if (payment.method === "razorpay") {
      try {
        // Import the API client dynamically to avoid circular dependencies
        const { api } = await import("@/lib/api/client");
        const response = await api.post("/payments/create-order", {
          sales_order_id: payment.transactionReference,
        });
        
        return {
          success: true,
          transactionReference: response.data.provider_order_id,
          razorpayOrderId: response.data.raw_response?.order_id,
          razorpayKeyId: response.data.raw_response?.key_id,
        };
      } catch (error: any) {
        return {
          success: false,
          errorMessage: error.response?.data?.detail || "Failed to create Razorpay order",
        };
      }
    }

    return { success: false, errorMessage: `Payment method ${payment.method} is currently unsupported.` };
  }
}
export const posPaymentAdapter = new PosPaymentAdapter();
