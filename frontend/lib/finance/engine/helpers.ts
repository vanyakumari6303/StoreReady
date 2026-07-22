// ─────────────────────────────────────────────────────────────
// Finance Engine Helpers
// Utility functions for unique IDs, date checks, and codes
// ─────────────────────────────────────────────────────────────

/**
 * Generates a unique transaction identifier with prefix.
 */
export function generateId(prefix: string): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}_${timestamp}_${random}`;
}

/**
 * Compares two date ranges to check overlap values.
 */
export function isDateWithinRange(dateStr: string, startStr: string, endStr: string): boolean {
  const date = new Date(dateStr).getTime();
  const start = new Date(startStr).getTime();
  const end = new Date(endStr).getTime();
  return date >= start && date <= end;
}
