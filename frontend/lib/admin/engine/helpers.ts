// ─────────────────────────────────────────────────────────────
// Admin Engine Helpers
// Utility functions for unique IDs
// ─────────────────────────────────────────────────────────────

/**
 * Generates a unique administration identifier with prefix.
 */
export function generateId(prefix: string): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}_${timestamp}_${random}`;
}
