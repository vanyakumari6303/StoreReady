// ─────────────────────────────────────────────────────────────
// StoreReady Core — DI Service Registry
// Symbol-based tokens for every service in the platform
// ─────────────────────────────────────────────────────────────

/**
 * TOKENS is the single source of truth for all DI injection tokens.
 *
 * Rules:
 * - One Symbol per service
 * - Symbol description matches the interface name
 * - Never use strings as tokens
 *
 * Usage:
 *   container.resolve<ILogger>(TOKENS.Logger)
 */
export const TOKENS = {
  // ── Platform Infrastructure ──
  Logger:               Symbol("ILogger"),
  Clock:                Symbol("IClock"),
  IdGenerator:          Symbol("IIdGenerator"),
  StorageProvider:      Symbol("IStorageProvider"),
  ConfigProvider:       Symbol("IConfigProvider"),
  ConfigRegistry:       Symbol("IConfigRegistry"),
  EventBus:             Symbol("IEventBus"),
  CacheProvider:        Symbol("ICacheProvider"),

  // ── Validation ──
  ValidationEngine:     Symbol("ValidationEngine"),

  // ── Security ──
  JwtManager:           Symbol("IAuthJwtManager"),
  SessionManager:       Symbol("ISessionManager"),
  MfaProvider:          Symbol("IMfaProvider"),
  PasswordHasher:       Symbol("IPasswordHasher"),
  SecretManager:        Symbol("ISecretManager"),
  RiskScoreEngine:      Symbol("IRiskScoreEngine"),
  RateLimiter:          Symbol("IRateLimitingEngine"),
  IncidentEngine:       Symbol("ISecurityIncidentEngine"),

  // ── Authorization ──
  AuthorizationEngine:  Symbol("IAuthorizationEngine"),
  RbacEngine:           Symbol("IRbacEngine"),
  AbacEngine:           Symbol("IAbacEngine"),

  // ── Repositories ──
  AdminRepository:      Symbol("IAdminRepository"),
  CrmRepository:        Symbol("ICrmRepository"),
  FinanceRepository:    Symbol("IFinanceRepository"),
  PosRepository:        Symbol("IPosRepository"),
  InventoryRepository:  Symbol("IInventoryRepository"),
  ReportingRepository:  Symbol("IReportingRepository"),
  ProcurementRepository:Symbol("IProcurementRepository"),
  PromotionsRepository: Symbol("IPromotionsRepository"),

  // ── Engines ──
  AdminEngine:          Symbol("IAdminEngine"),
  CrmEngine:            Symbol("ICrmEngine"),
  FinanceEngine:        Symbol("IFinanceEngine"),
  PosEngine:            Symbol("IPosEngine"),
  InventoryEngine:      Symbol("IInventoryEngine"),
  ReportingEngine:      Symbol("IReportingEngine"),
  ProcurementEngine:    Symbol("IProcurementEngine"),
  PromotionsEngine:     Symbol("IPromotionsEngine"),
  LicenseManager:       Symbol("ILicenseManager"),
  WorkflowEngine:       Symbol("IApprovalWorkflowEngine"),
  AuditChain:           Symbol("IAuditChainEngine"),
  HealthMonitor:        Symbol("IHealthMonitor"),
  Telemetry:            Symbol("IObservabilityTelemetry"),

  // ── Benchmark ──
  BenchmarkRunner:      Symbol("BenchmarkRunner"),
} as const;

export type TokenKey = keyof typeof TOKENS;
