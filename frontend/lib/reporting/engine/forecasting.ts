// ─────────────────────────────────────────────────────────────
// Statistical Forecasting Model
// Simple moving average projections (no AI dependencies)
// ─────────────────────────────────────────────────────────────

import { PerformanceForecast } from "../types";

export class ReportingForecastModel {
  /**
   * Projects next values using moving average trends.
   */
  public project(
    metricName: string,
    historical: number[]
  ): PerformanceForecast {
    if (historical.length === 0) {
      return {
        metricName,
        historicalValues: [],
        projectedValues: [100, 105, 110], // defaults
        trendDirection: "up",
      };
    }

    const windowSize = Math.min(3, historical.length);
    const slice = historical.slice(-windowSize);
    const sum = slice.reduce((s, val) => s + val, 0);
    const movingAvg = sum / windowSize;

    // Project 3 values
    const projectedValues = [
      Math.round(movingAvg * 1.02),
      Math.round(movingAvg * 1.04),
      Math.round(movingAvg * 1.06),
    ];

    const lastHist = historical[historical.length - 1];
    const trendDirection = movingAvg > lastHist ? "up" as const : movingAvg < lastHist ? "down" as const : "flat" as const;

    return {
      metricName,
      historicalValues: historical,
      projectedValues,
      trendDirection,
    };
  }
}
export const reportingForecastModel = new ReportingForecastModel();
