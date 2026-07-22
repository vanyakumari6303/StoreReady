// ─────────────────────────────────────────────────────────────
// StoreReady Core — Platform Configuration Defaults
// Centralized defaults for all system settings, caches, and timeouts
// ─────────────────────────────────────────────────────────────

export const PLATFORM_DEFAULTS = {
  // Cache TTLs
  CACHE_TTL_SECONDS: 300,
  CACHE_CLEANUP_INTERVAL_SECONDS: 60,

  // Authentication & Security
  MAX_FAILED_LOGINS: 5,
  PASSWORD_MIN_LENGTH: 8,
  SESSION_IDLE_TIMEOUT_MINUTES: 15,
  SESSION_ABSOLUTE_TIMEOUT_HOURS: 8,
  MAX_CONCURRENT_SESSIONS: 3,

  // Rate Limiting
  RATE_LIMIT_WINDOW_SECONDS: 60,
  RATE_LIMIT_MAX_REQUESTS: 100,
  RATE_LIMIT_BURST_ALLOWANCE: 10,

  // Pagination Defaults
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,

  // Formatting & Localization
  DEFAULT_CURRENCY: "INR",
  DEFAULT_LOCALE: "en-IN",
  DEFAULT_TIMEZONE: "Asia/Kolkata",

  // Licensing & Multi-tenant limits
  LICENSE_TRIAL_DURATION_DAYS: 14,
  MAX_STORES_STARTER_PLAN: 3,
  MAX_STORES_PROFESSIONAL_PLAN: 10,
} as const;
