// ─────────────────────────────────────────────────────────────
// StoreReady — Shared Browser-Safe localStorage Utility
// Used by all feature modules (POS, CRM, Finance, etc.)
// ─────────────────────────────────────────────────────────────

/**
 * Read a value from localStorage with envelope unwrapping support.
 * Returns `fallback` if key is absent or parsing fails.
 */
export function readFromStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    // Support envelope format { data: ... } and plain format
    if (parsed && typeof parsed === "object" && "data" in parsed) {
      return parsed.data as T;
    }
    return parsed as T;
  } catch {
    return fallback;
  }
}

/**
 * Write a value to localStorage wrapped in a versioned envelope.
 */
export function writeToStorage<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      key,
      JSON.stringify({
        version: 1,
        data: value,
        updatedAt: new Date().toISOString(),
      })
    );
  } catch {
    // Silently ignore storage quota errors
  }
}

/**
 * Generate a unique prefixed ID without DI dependencies.
 */
export function newId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).substring(2, 11).toUpperCase()}`;
}

/**
 * Return current ISO timestamp without DI dependencies.
 */
export function nowISO(): string {
  return new Date().toISOString();
}
