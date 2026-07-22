// ─────────────────────────────────────────────────────────────
// StoreReady Core — Storage Provider Abstraction
// Decouples repositories from direct localStorage dependency
// ─────────────────────────────────────────────────────────────

/**
 * IStorageProvider abstracts the persistence mechanism.
 * Implementations: LocalStorageProvider, MemoryStorageProvider (tests),
 * and future: IndexedDB, SQLite, REST API, GraphQL, Supabase.
 */
export interface IStorageProvider {
  get<T>(key: string): T | null;
  set<T>(key: string, value: T): void;
  remove(key: string): void;
  has(key: string): boolean;
  keys(): string[];
  clear(): void;
}

/** @internal Version envelope wrapping stored data */
interface StorageEnvelope<T> {
  v: number;           // schema version
  ts: string;          // last written timestamp
  data: T;
}

const CURRENT_VERSION = 1;

function wrap<T>(data: T): StorageEnvelope<T> {
  return { v: CURRENT_VERSION, ts: new Date().toISOString(), data };
}

function unwrap<T>(raw: string): T | null {
  try {
    const envelope: StorageEnvelope<T> = JSON.parse(raw);
    // Future: if envelope.v !== CURRENT_VERSION → run migration
    return envelope.data;
  } catch {
    return null;
  }
}

// ───── LocalStorageProvider ─────

/**
 * Production implementation — delegates to window.localStorage.
 * SSR-safe: returns null when window is not available.
 */
export class LocalStorageProvider implements IStorageProvider {
  private available(): boolean {
    return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
  }

  get<T>(key: string): T | null {
    if (!this.available()) return null;
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return unwrap<T>(raw);
  }

  set<T>(key: string, value: T): void {
    if (!this.available()) return;
    window.localStorage.setItem(key, JSON.stringify(wrap(value)));
  }

  remove(key: string): void {
    if (!this.available()) return;
    window.localStorage.removeItem(key);
  }

  has(key: string): boolean {
    if (!this.available()) return false;
    return window.localStorage.getItem(key) !== null;
  }

  keys(): string[] {
    if (!this.available()) return [];
    return Object.keys(window.localStorage);
  }

  clear(): void {
    if (!this.available()) return;
    window.localStorage.clear();
  }
}

// ───── MemoryStorageProvider ─────

/**
 * In-memory implementation — for unit tests, SSR, and Storybook.
 * Does NOT persist across page reloads.
 */
export class MemoryStorageProvider implements IStorageProvider {
  private store = new Map<string, string>();

  get<T>(key: string): T | null {
    const raw = this.store.get(key);
    if (!raw) return null;
    return unwrap<T>(raw);
  }

  set<T>(key: string, value: T): void {
    this.store.set(key, JSON.stringify(wrap(value)));
  }

  remove(key: string): void {
    this.store.delete(key);
  }

  has(key: string): boolean {
    return this.store.has(key);
  }

  keys(): string[] {
    return Array.from(this.store.keys());
  }

  clear(): void {
    this.store.clear();
  }
}

// ───── Default Singleton ─────

export const defaultStorageProvider: IStorageProvider = new LocalStorageProvider();
