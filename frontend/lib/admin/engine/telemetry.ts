// ─────────────────────────────────────────────────────────────
// StoreReady Admin — Observability Telemetry Engine
// Tracks latency, errors, auth failures, and cache efficiency
// ─────────────────────────────────────────────────────────────

export interface TelemetryMetrics {
  totalRequests: number;
  totalErrors: number;
  authorizationFailures: number;
  cacheHits: number;
  cacheMisses: number;
  averageLatencyMs: number;
  p95LatencyMs: number;
  errorRate: number;        // 0-1 ratio
  cacheHitRatio: number;    // 0-1 ratio
}

export interface IObservabilityTelemetry {
  recordRequest(latencyMs: number, success: boolean): void;
  recordAuthFailure(): void;
  recordCacheHit(): void;
  recordCacheMiss(): void;
  getMetrics(): TelemetryMetrics;
  reset(): void;
}

export class TelemetryEngine implements IObservabilityTelemetry {
  private requests = 0;
  private errors = 0;
  private authFailures = 0;
  private cacheHits = 0;
  private cacheMisses = 0;
  private latencies: number[] = [];

  public recordRequest(latencyMs: number, success: boolean): void {
    this.requests++;
    this.latencies.push(latencyMs);
    if (!success) this.errors++;
  }

  public recordAuthFailure(): void {
    this.authFailures++;
    this.errors++;
  }

  public recordCacheHit(): void { this.cacheHits++; }

  public recordCacheMiss(): void { this.cacheMisses++; }

  public getMetrics(): TelemetryMetrics {
    const sorted = [...this.latencies].sort((a, b) => a - b);
    const avg = this.latencies.length > 0
      ? this.latencies.reduce((s, v) => s + v, 0) / this.latencies.length
      : 0;
    const p95 = sorted.length > 0
      ? sorted[Math.floor(sorted.length * 0.95)]
      : 0;

    const totalCache = this.cacheHits + this.cacheMisses;

    return {
      totalRequests: this.requests,
      totalErrors: this.errors,
      authorizationFailures: this.authFailures,
      cacheHits: this.cacheHits,
      cacheMisses: this.cacheMisses,
      averageLatencyMs: Math.round(avg * 100) / 100,
      p95LatencyMs: Math.round(p95 * 100) / 100,
      errorRate: this.requests > 0 ? this.errors / this.requests : 0,
      cacheHitRatio: totalCache > 0 ? this.cacheHits / totalCache : 0,
    };
  }

  public reset(): void {
    this.requests = 0;
    this.errors = 0;
    this.authFailures = 0;
    this.cacheHits = 0;
    this.cacheMisses = 0;
    this.latencies = [];
  }
}

export const defaultTelemetry = new TelemetryEngine();
