// ─────────────────────────────────────────────────────────────
// Reporting Engine Helpers
// Utility functions for unique IDs and date range lookups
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
 * Checks if a date falls within range limits.
 */
export function isDateInRange(target: string, from: string, to: string): boolean {
  const t = new Date(target).getTime();
  const f = new Date(from).getTime();
  const o = new Date(to).getTime();
  return t >= f && t <= o;
}
