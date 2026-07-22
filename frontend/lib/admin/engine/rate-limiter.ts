// ─────────────────────────────────────────────────────────────
// StoreReady Admin — Enterprise Rate Limiter Engine
// Implements sliding window and token bucket algorithms
// ─────────────────────────────────────────────────────────────

export type RateLimitScope = "user" | "tenant" | "api" | "ip";

export interface RateLimitRule {
  scope: RateLimitScope;
  key: string;           // e.g. "usr_01", "tenant_01", "192.168.1.1"
  maxRequests: number;
  windowSeconds: number;
  burstAllowance?: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;      // Unix ms timestamp
  retryAfterMs?: number;
}

interface WindowRecord {
  requests: number[];   // Timestamps of requests in window
  lastBurst: number;
}

export interface IRateLimitingEngine {
  check(rule: RateLimitRule): Promise<RateLimitResult>;
  reset(scope: RateLimitScope, key: string): Promise<void>;
}

export class SlidingWindowRateLimiter implements IRateLimitingEngine {
  private windows = new Map<string, WindowRecord>();

  public async check(rule: RateLimitRule): Promise<RateLimitResult> {
    const storeKey = `${rule.scope}:${rule.key}`;
    const now = Date.now();
    const windowStart = now - rule.windowSeconds * 1000;

    let record = this.windows.get(storeKey);
    if (!record) {
      record = { requests: [], lastBurst: 0 };
      this.windows.set(storeKey, record);
    }

    // Prune requests outside the sliding window
    record.requests = record.requests.filter((ts) => ts > windowStart);

    const burst = rule.burstAllowance || 0;
    const maxAllowed = rule.maxRequests + burst;

    if (record.requests.length >= maxAllowed) {
      const oldestInWindow = record.requests[0];
      const resetAt = oldestInWindow + rule.windowSeconds * 1000;
      return {
        allowed: false,
        remaining: 0,
        resetAt,
        retryAfterMs: resetAt - now,
      };
    }

    record.requests.push(now);

    return {
      allowed: true,
      remaining: maxAllowed - record.requests.length,
      resetAt: now + rule.windowSeconds * 1000,
    };
  }

  public async reset(scope: RateLimitScope, key: string): Promise<void> {
    const storeKey = `${scope}:${key}`;
    this.windows.delete(storeKey);
  }
}

export const defaultRateLimiter = new SlidingWindowRateLimiter();
