// ─────────────────────────────────────────────────────────────
// Business Health Score Rollup Calculator
// Computes normalized health ratings across core KPI segments
// ─────────────────────────────────────────────────────────────

export interface HealthScoreRollup {
  revenueScore: number;     // 0-100
  marginScore: number;      // 0-100
  customerScore: number;    // 0-100
  inventoryScore: number;   // 0-100
  supplierScore: number;    // 0-100
  liquidityScore: number;   // 0-100
  compositeHealthScore: number; // 0-100 average
}

/**
 * Calculates a normalized health index rollup based on business performance.
 */
export function calculateBusinessHealth(
  revenue: number,
  netMargin: number,
  customerCount: number,
  lowStockCount: number,
  leadTimeAvgDays: number,
  currentRatio: number
): HealthScoreRollup {
  // Normalize each metric to 0-100 limits
  const revenueScore = Math.min(100, Math.max(0, Math.round((revenue / 50000) * 100)));
  const marginScore = Math.min(100, Math.max(0, Math.round(netMargin * 2))); // e.g. 30% margin = 60 pts
  const customerScore = Math.min(100, Math.max(0, Math.round((customerCount / 100) * 100)));
  const inventoryScore = Math.max(0, 100 - lowStockCount * 10); // Deduct 10 pts per low stock alert
  const supplierScore = Math.max(0, 100 - leadTimeAvgDays * 15);  // Deduct 15 pts per day avg delay
  const liquidityScore = Math.min(100, Math.max(0, Math.round((currentRatio / 2) * 100)));

  const compositeHealthScore = Math.round(
    (revenueScore + marginScore + customerScore + inventoryScore + supplierScore + liquidityScore) / 6
  );

  return {
    revenueScore,
    marginScore,
    customerScore,
    inventoryScore,
    supplierScore,
    liquidityScore,
    compositeHealthScore,
  };
}
