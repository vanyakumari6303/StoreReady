// ─────────────────────────────────────────────────────────────
// Procurement Engine Helpers
// Pure utility functions: ID generators, deep clone, formatters
// ─────────────────────────────────────────────────────────────

/**
 * Generates a unique ID with the given prefix.
 * Format: prefix_TIMESTAMP_RANDOM
 */
export function generateId(prefix: string): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `${prefix}_${timestamp}_${random}`;
}

/**
 * Generates a sequential formatted number for POs, GRNs, etc.
 * Format: PREFIX-YYYY-NNNN
 */
export function generateSequentialNumber(prefix: string, existingNumbers: string[]): string {
  const year = new Date().getFullYear();
  const yearPrefix = `${prefix}-${year}-`;

  let maxSequence = 0;
  existingNumbers.forEach((num) => {
    if (num.startsWith(yearPrefix)) {
      const seq = parseInt(num.substring(yearPrefix.length), 10);
      if (!isNaN(seq) && seq > maxSequence) {
        maxSequence = seq;
      }
    }
  });

  const nextSequence = (maxSequence + 1).toString().padStart(4, "0");
  return `${yearPrefix}${nextSequence}`;
}

/**
 * Deep clones an object to prevent mutation of inputs.
 */
export function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * Generates a unique processing ID for GRN idempotency.
 */
export function generateProcessingId(): string {
  return `proc_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
}

/**
 * Formats a currency amount with the given symbol.
 */
export function formatCurrency(amount: number, symbol: string = "₹"): string {
  return `${symbol}${amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/**
 * Calculates the number of days between two ISO date strings.
 */
export function daysBetween(dateA: string, dateB: string): number {
  const msPerDay = 1000 * 60 * 60 * 24;
  const a = new Date(dateA).getTime();
  const b = new Date(dateB).getTime();
  return Math.round(Math.abs(b - a) / msPerDay);
}

/**
 * Rounds a number to two decimal places (for financial calculations).
 */
export function roundToTwo(num: number): number {
  return Math.round((num + Number.EPSILON) * 100) / 100;
}
