// ─────────────────────────────────────────────────────────────
// POS Engine Helpers
// Utility functions for ID generation, cloning, and sequential numbers
// ─────────────────────────────────────────────────────────────

/**
 * Generates a unique UUID-like token.
 */
export function generateUuid(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Generates a unique ID with prefix.
 */
export function generateId(prefix: string): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}_${timestamp}_${random}`;
}

/**
 * Generates sequential formatted numbers (e.g. REC-YYYY-NNNN).
 */
export function generateSequentialNumber(prefix: string, existing: string[]): string {
  const year = new Date().getFullYear();
  const yearPrefix = `${prefix}-${year}-`;

  let maxSequence = 0;
  existing.forEach((num) => {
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
 * Performs a deep clone.
 */
export function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}
