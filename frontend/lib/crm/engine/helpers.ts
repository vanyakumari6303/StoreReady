// ─────────────────────────────────────────────────────────────
// CRM Engine Helpers
// Utility functions for unique IDs, date checks, and scores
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
 * Calculates date offsets to determine recency in days.
 */
export function calculateDaysDifference(dateString?: string): number {
  if (!dateString) return 999;
  const lastDate = new Date(dateString).getTime();
  const diffTime = Math.abs(Date.now() - lastDate);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}
