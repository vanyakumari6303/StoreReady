// ─────────────────────────────────────────────────────────────
// StoreReady Core — In-Memory Cache Provider Implementation
// Implements ICacheProvider using a JS Map with TTL checks
// ─────────────────────────────────────────────────────────────

import { ICacheProvider, CacheStats } from "./cache-provider";

interface CacheItem<T = unknown> {
  value: T;
  expiresAt: number;
  createdAt: number;
  lastAccessed: number;
}

export class MemoryCacheProvider implements ICacheProvider {
  private cache = new Map<string, CacheItem>();
  private hitsCount = 0;
  private missesCount = 0;

  public async get<T>(key: string): Promise<T | null> {
    const item = this.cache.get(key);
    if (!item) {
      this.missesCount++;
      return null;
    }

    if (Date.now() > item.expiresAt) {
      this.cache.delete(key);
      this.missesCount++;
      return null;
    }

    item.lastAccessed = Date.now();
    this.hitsCount++;
    return item.value as T;
  }

  public async set<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
    const now = Date.now();
    this.cache.set(key, {
      value,
      expiresAt: now + ttlSeconds * 1000,
      createdAt: now,
      lastAccessed: now,
    });
  }

  public async delete(key: string): Promise<void> {
    this.cache.delete(key);
  }

  public async clear(): Promise<void> {
    this.cache.clear();
    this.hitsCount = 0;
    this.missesCount = 0;
  }

  public async has(key: string): Promise<boolean> {
    const item = this.cache.get(key);
    if (!item) return false;
    if (Date.now() > item.expiresAt) {
      this.cache.delete(key);
      return false;
    }
    return true;
  }

  public async touch(key: string, ttlSeconds: number): Promise<boolean> {
    const item = this.cache.get(key);
    if (!item || Date.now() > item.expiresAt) {
      return false;
    }
    item.expiresAt = Date.now() + ttlSeconds * 1000;
    item.lastAccessed = Date.now();
    return true;
  }

  public async keys(namespace?: string): Promise<string[]> {
    const allKeys = Array.from(this.cache.keys());
    // Prune expired on the fly to return accurate keys
    const validKeys: string[] = [];
    const now = Date.now();

    for (const key of allKeys) {
      const item = this.cache.get(key);
      if (item && now <= item.expiresAt) {
        if (!namespace || key.startsWith(`${namespace}:`)) {
          validKeys.push(key);
        }
      } else {
        this.cache.delete(key);
      }
    }

    return validKeys;
  }

  public async stats(): Promise<CacheStats> {
    // Prune before count
    const now = Date.now();
    for (const [key, item] of this.cache.entries()) {
      if (now > item.expiresAt) {
        this.cache.delete(key);
      }
    }

    return {
      hits: this.hitsCount,
      misses: this.missesCount,
      keysCount: this.cache.size,
    };
  }
}

export const defaultMemoryCache = new MemoryCacheProvider();
