// ─────────────────────────────────────────────────────────────
// POS Engine Validators
// Pure validation checks for cart items, sessions, and payments
// ─────────────────────────────────────────────────────────────

import { PosTransactionContext, PosSession } from "../types";

export interface PosValidationResult {
  valid: boolean;
  errors: string[];
}

/**
 * Validates baseline transaction properties.
 */
export function validateTransactionContext(
  context: PosTransactionContext
): PosValidationResult {
  const errors: string[] = [];

  if (!context.tenantId) {
    errors.push("Tenant ID is missing or invalid.");
  }

  if (!context.session || context.session.status !== "open") {
    errors.push("No active cashier session exists.");
  }

  if (!context.cart || context.cart.length === 0) {
    errors.push("Cannot checkout an empty shopping cart.");
  }

  // Validate cart quantities and costs
  if (context.cart) {
    context.cart.forEach((item, index) => {
      if (item.quantity <= 0) {
        errors.push(`Line item ${index + 1} (${item.productName}): Quantity must be greater than zero.`);
      }
      if (item.unitPrice < 0) {
        errors.push(`Line item ${index + 1} (${item.productName}): Price cannot be negative.`);
      }
    });
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validates if total payment matches final invoice amount.
 */
export function validatePaymentAmounts(
  payments: { amount: number }[],
  totalDue: number
): PosValidationResult {
  const errors: string[] = [];
  const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);

  if (totalPaid < totalDue) {
    errors.push(`Insufficient payment. Total Due: ₹${totalDue.toLocaleString()}, Total Paid: ₹${totalPaid.toLocaleString()}`);
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
