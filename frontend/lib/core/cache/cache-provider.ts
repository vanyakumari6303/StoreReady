// ─────────────────────────────────────────────────────────────
// StoreReady Core — Cache Provider Abstraction
// Centralizes all key-value caching contracts for the ERP system
// ─────────────────────────────────────────────────────────────

export interface CacheStats {
  hits: number;
  misses: number;
  keysCount: number;
}

export interface ICacheProvider {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttlSeconds: number): Promise<void>;
  delete(key: string): Promise<void>;
  clear(): Promise<void>;
  has(key: string): Promise<boolean>;
  touch(key: string, ttlSeconds: number): Promise<boolean>;
  keys(namespace?: string): Promise<string[]>;
  stats(): Promise<CacheStats>;
}
