// ─────────────────────────────────────────────────────────────
// BI Dashboard Cache Configuration
// Cache expiration thresholds and intervals
// ─────────────────────────────────────────────────────────────

export const ReportingEngineConfig = {
  // Snapshot cache settings
  cacheTtlSeconds: 300, // 5 minutes cache snapshot

  // Default forecast parameters
  forecastWindowMonths: 3,
};
export const REPORTING_CONFIG = ReportingEngineConfig;
