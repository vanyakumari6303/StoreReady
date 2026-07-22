// ─────────────────────────────────────────────────────────────
// Finance Engine Validators
// Input verification rules for general journal postings
// ─────────────────────────────────────────────────────────────

import { JournalLine } from "../types";

export interface FinanceValidationResult {
  valid: boolean;
  errors: string[];
}

/**
 * Validates double-entry transaction equations.
 * Verifies that the sum of Debits equals Credits (Total line value == 0).
 */
export function validateJournalLines(
  lines: JournalLine[]
): FinanceValidationResult {
  const errors: string[] = [];

  if (lines.length === 0) {
    errors.push("Transaction must contain at least one journal line.");
    return { valid: false, errors };
  }

  // Sum lines amount (Debits are positive, Credits are negative)
  const sum = lines.reduce((acc, line) => acc + line.amount, 0);

  if (Math.abs(sum) > 0.001) {
    errors.push(`Unbalanced entry! Debit must equal Credit. Out-of-balance: ${sum}`);
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
