// ─────────────────────────────────────────────────────────────
// Reporting Aggregations Engine
// Aggregates array datasets centrally
// ─────────────────────────────────────────────────────────────

/**
 * Computes average values safely.
 */
export function calculateAverage(total: number, count: number): number {
  return count > 0 ? total / count : 0;
}

/**
 * Computes growth percentage changes.
 */
export function calculateGrowthRate(current: number, previous: number): number {
  if (previous <= 0) return 0;
  return Number((((current - previous) / previous) * 100).toFixed(2));
}
