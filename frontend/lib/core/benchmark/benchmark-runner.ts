// ─────────────────────────────────────────────────────────────
// StoreReady Core — Benchmark Suite Framework
// Standardizes latency stats, standard deviation, and memory estimations
// ─────────────────────────────────────────────────────────────

export interface BenchmarkReport {
  name: string;
  iterations: number;
  avgMs: number;
  medianMs: number;
  p95Ms: number;
  minMs: number;
  maxMs: number;
  stdDevMs: number;
  memoryEstimateKb?: number;
  passed: boolean;
  slaMs?: number;
}

export type BenchmarkFunction = () => void | Promise<void>;

export class BenchmarkSuite {
  private cases = new Map<string, { fn: BenchmarkFunction; slaMs?: number }>();

  public add(name: string, fn: BenchmarkFunction, slaMs?: number): this {
    this.cases.set(name, { fn, slaMs });
    return this;
  }

  public async run(iterations = 100): Promise<BenchmarkReport[]> {
    const reports: BenchmarkReport[] = [];

    for (const [name, { fn, slaMs }] of this.cases.entries()) {
      const timings: number[] = [];
      
      // Attempt to capture starting memory if browser supports it
      const startMem = this.getMemoryUsage();

      for (let i = 0; i < iterations; i++) {
        const start = performance.now();
        const res = fn();
        if (res instanceof Promise) {
          await res;
        }
        const duration = performance.now() - start;
        timings.push(duration);
      }

      const endMem = this.getMemoryUsage();
      const memoryEstimateKb = startMem !== undefined && endMem !== undefined 
        ? Math.max(0, (endMem - startMem) / 1024) 
        : undefined;

      // Sort for statistics
      timings.sort((a, b) => a - b);

      const sum = timings.reduce((s, v) => s + v, 0);
      const avgMs = sum / iterations;
      const minMs = timings[0];
      const maxMs = timings[timings.length - 1];

      // Median
      const mid = Math.floor(iterations / 2);
      const medianMs = iterations % 2 !== 0 ? timings[mid] : (timings[mid - 1] + timings[mid]) / 2;

      // P95
      const p95Index = Math.min(iterations - 1, Math.floor(iterations * 0.95));
      const p95Ms = timings[p95Index];

      // Standard Deviation
      const variance = timings.reduce((s, v) => s + Math.pow(v - avgMs, 2), 0) / iterations;
      const stdDevMs = Math.sqrt(variance);

      const passed = slaMs !== undefined ? p95Ms <= slaMs : true;

      reports.push({
        name,
        iterations,
        avgMs: this.round(avgMs),
        medianMs: this.round(medianMs),
        p95Ms: this.round(p95Ms),
        minMs: this.round(minMs),
        maxMs: this.round(maxMs),
        stdDevMs: this.round(stdDevMs),
        memoryEstimateKb: memoryEstimateKb !== undefined ? this.round(memoryEstimateKb) : undefined,
        passed,
        slaMs
      });
    }

    return reports;
  }

  private round(val: number): number {
    return Math.round(val * 1000) / 1000;
  }

  private getMemoryUsage(): number | undefined {
    if (typeof window !== "undefined" && window.performance && (window.performance as { memory?: { usedJSHeapSize: number } }).memory) {
      return (window.performance as { memory?: { usedJSHeapSize: number } }).memory!.usedJSHeapSize;
    }
    return undefined;
  }
}
