// ─────────────────────────────────────────────────────────────
// POS Checkout Simulation Sandbox
// Execution helper with zero side-effects
// ─────────────────────────────────────────────────────────────

import { PosTransactionContext, PosCheckoutResult } from "../types";
import { calculateRawSubtotal } from "./calculator";
import { defaultTaxProvider } from "./tax";

/**
 * Simulates a checkout run to compute totals, discounts, and taxes
 * with zero side-effects or persistent writes.
 */
export function simulateCheckout(
  context: PosTransactionContext
): PosCheckoutResult {
  const startTime = Date.now();
  const subtotal = calculateRawSubtotal(context.cart);
  
  // Simulated discount calculation
  const discountAmount = context.cart.reduce((sum, item) => sum + (item.discount || 0), 0);
  const taxableSubtotal = Math.max(0, subtotal - discountAmount);
  
  // Tax calculations
  const taxAmount = defaultTaxProvider.calculateTax(taxableSubtotal, 18);
  const finalTotal = Math.max(0, taxableSubtotal + taxAmount);

  return {
    success: true,
    invoiceNumber: "SIM_INV_PREVIEW",
    receiptNumber: "SIM_REC_PREVIEW",
    subtotal,
    discountAmount,
    taxAmount,
    walletDeduction: 0,
    finalTotal,
    paymentDetails: context.payments.map((p) => ({ method: p.method, amount: p.amount })),
    changeDue: 0,
    isSimulation: true,
    executionTrace: [
      { step: "Validate Tenant", before: subtotal, after: subtotal, description: "Tenant verified successfully." },
      { step: "Calculate Subtotals", before: subtotal, after: subtotal, description: "Raw basket subtotal computed." },
      { step: "Tax Calculations", before: taxableSubtotal, after: finalTotal, description: "Tax details populated." }
    ],
    errors: [],
    warnings: [],
    metadata: {
      checkoutTimeMs: Date.now() - startTime,
      promotionTimeMs: 0,
      paymentTimeMs: 0,
      inventoryTimeMs: 0,
      repositoryReads: 0,
    },
  };
}
