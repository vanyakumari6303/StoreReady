import { createPromotionEngine } from "./promotion-engine";
import { FIXTURE_CUSTOMERS, FIXTURE_CARTS } from "./test-fixtures";

export interface BenchmarkReport {
  runs: number;
  totalDurationMs: number;
  averageLatencyMs: number;
  evaluatedPromotionCount: number;
  memoryEstimateKb: number;
  repositoryReadCount: number;
}

export async function runBenchmark(runsCount: number = 100): Promise<BenchmarkReport> {
  const engine = createPromotionEngine();
  const context = {
    customer: FIXTURE_CUSTOMERS.vip,
    cart: FIXTURE_CARTS.large,
    useWallet: true,
    tenantId: "tenant_test",
    date: new Date().toISOString(),
    isSimulation: true,
  };

  const start = Date.now();
  let totalEvaluated = 0;
  let totalReads = 0;

  for (let i = 0; i < runsCount; i++) {
    const result = await engine.simulateInvoice(context);
    totalEvaluated += result.metadata.evaluatedPromotionCount;
    totalReads += result.metadata.repositoryReadCount;
  }

  const duration = Date.now() - start;

  // Compute memory estimate (simulated or performance.memory API)
  const perf = performance as { memory?: { usedJSHeapSize: number } } | undefined;
  const memoryEstimate = (typeof performance !== "undefined" && perf?.memory)
    ? Math.round(perf.memory!.usedJSHeapSize / 1024)
    : 10240; // Default simulated footprint placeholder 10MB

  return {
    runs: runsCount,
    totalDurationMs: duration,
    averageLatencyMs: Number((duration / runsCount).toFixed(3)),
    evaluatedPromotionCount: totalEvaluated,
    memoryEstimateKb: memoryEstimate,
    repositoryReadCount: totalReads,
  };
}
