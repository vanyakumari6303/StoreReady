// ─────────────────────────────────────────────────────────────
// StoreReady Core — Centralized Error Code Registry
//
// Reserved numeric ranges (NEVER reuse a number):
//
//   CORE   000–099   Platform infrastructure
//   AUTH   100–199   Authentication & identity
//   SESS   200–299   Session management
//   RBAC   300–349   Role-based access control
//   ABAC   350–399   Attribute-based access control
//   CRM    400–499   Customer relationship management
//   FIN    500–599   Finance & accounting
//   POS    600–699   Point of sale
//   INV    700–799   Inventory management
//   RPT    800–899   Reporting & analytics
//   PROC   900–949   Procurement
//   PROMO  950–979   Promotions engine
//   ADM    980–999   Administration & governance
//
// ─────────────────────────────────────────────────────────────

export const ERROR_CODES = {

  // ── CORE (000–099) ──
  CORE_UNKNOWN:                "CORE-000",
  CORE_VALIDATION_FAILED:      "CORE-001",
  CORE_NOT_FOUND:              "CORE-002",
  CORE_ALREADY_EXISTS:         "CORE-003",
  CORE_UNAUTHORIZED:           "CORE-004",
  CORE_FORBIDDEN:              "CORE-005",
  CORE_INVALID_ARGUMENT:       "CORE-006",
  CORE_OPERATION_FAILED:       "CORE-007",
  CORE_TIMEOUT:                "CORE-008",
  CORE_RATE_LIMITED:           "CORE-009",
  CORE_STORAGE_FAILED:         "CORE-010",
  CORE_SERIALIZATION_FAILED:   "CORE-011",
  CORE_VERSION_MISMATCH:       "CORE-012",
  CORE_FEATURE_DISABLED:       "CORE-013",
  CORE_DI_RESOLUTION_FAILED:   "CORE-014",

  // ── AUTH (100–199) ──
  AUTH_INVALID_TOKEN:          "AUTH-100",
  AUTH_EXPIRED_TOKEN:          "AUTH-101",
  AUTH_INVALID_SIGNATURE:      "AUTH-102",
  AUTH_VERSION_MISMATCH:       "AUTH-103",
  AUTH_CSRF_MISMATCH:          "AUTH-104",
  AUTH_FINGERPRINT_MISMATCH:   "AUTH-105",
  AUTH_USER_BLOCKED:           "AUTH-106",
  AUTH_INVALID_CREDENTIALS:    "AUTH-107",
  AUTH_ACCOUNT_LOCKED:         "AUTH-108",
  AUTH_PASSWORD_EXPIRED:       "AUTH-109",
  AUTH_MFA_REQUIRED:           "AUTH-110",
  AUTH_MFA_INVALID:            "AUTH-111",
  AUTH_MFA_EXPIRED:            "AUTH-112",

  // ── SESSION (200–299) ──
  SESS_NOT_FOUND:              "SESS-200",
  SESS_EXPIRED_IDLE:           "SESS-201",
  SESS_EXPIRED_ABSOLUTE:       "SESS-202",
  SESS_REVOKED:                "SESS-203",
  SESS_CONCURRENT_LIMIT:       "SESS-204",
  SESS_DEVICE_CHANGED:         "SESS-205",
  SESS_TOKEN_REUSE:            "SESS-206",

  // ── RBAC (300–349) ──
  RBAC_UNAUTHORIZED:           "RBAC-300",
  RBAC_ROLE_NOT_FOUND:         "RBAC-301",
  RBAC_PERMISSION_DENIED:      "RBAC-302",
  RBAC_ROLE_CYCLE_DETECTED:    "RBAC-303",
  RBAC_SYSTEM_ROLE_IMMUTABLE:  "RBAC-304",

  // ── ABAC (350–399) ──
  ABAC_POLICY_VIOLATION:       "ABAC-350",
  ABAC_STORE_SCOPE_VIOLATION:  "ABAC-351",
  ABAC_FINANCE_CAP_EXCEEDED:   "ABAC-352",
  ABAC_HR_MODULE_RESTRICTED:   "ABAC-353",
  ABAC_REFUND_CAP_EXCEEDED:    "ABAC-354",

  // ── CRM (400–499) ──
  CRM_CUSTOMER_NOT_FOUND:      "CRM-400",
  CRM_PROFILE_INVALID:         "CRM-401",
  CRM_LOYALTY_CALC_FAILED:     "CRM-402",
  CRM_WALLET_INSUFFICIENT:     "CRM-403",
  CRM_TIER_UPGRADE_FAILED:     "CRM-404",
  CRM_REMINDER_NOT_FOUND:      "CRM-405",
  CRM_ACTIVITY_INVALID:        "CRM-406",
  CRM_SEGMENT_FAILED:          "CRM-407",
  CRM_RECOMMENDATION_FAILED:   "CRM-408",
  CRM_EMAIL_INVALID:           "CRM-409",

  // ── FINANCE (500–599) ──
  FIN_PERIOD_CLOSED:           "FIN-500",
  FIN_JOURNAL_UNBALANCED:      "FIN-501",
  FIN_ACCOUNT_NOT_FOUND:       "FIN-502",
  FIN_DUPLICATE_ENTRY:         "FIN-503",
  FIN_APPROVAL_CAP_EXCEEDED:   "FIN-504",
  FIN_RECONCILIATION_FAILED:   "FIN-505",
  FIN_CURRENCY_MISMATCH:       "FIN-506",
  FIN_NEGATIVE_BALANCE:        "FIN-507",
  FIN_REPORT_FAILED:           "FIN-508",
  FIN_PERIOD_NOT_FOUND:        "FIN-509",

  // ── POS (600–699) ──
  POS_CART_EMPTY:              "POS-600",
  POS_PRODUCT_NOT_FOUND:       "POS-601",
  POS_INSUFFICIENT_STOCK:      "POS-602",
  POS_PAYMENT_FAILED:          "POS-603",
  POS_REFUND_LIMIT_EXCEEDED:   "POS-604",
  POS_SESSION_CLOSED:          "POS-605",
  POS_DISCOUNT_INVALID:        "POS-606",
  POS_PROMOTION_INVALID:       "POS-607",
  POS_RECEIPT_FAILED:          "POS-608",
  POS_SHIFT_NOT_OPEN:          "POS-609",

  // ── INVENTORY (700–799) ──
  INV_PRODUCT_NOT_FOUND:       "INV-700",
  INV_INSUFFICIENT_STOCK:      "INV-701",
  INV_TRANSFER_FAILED:         "INV-702",
  INV_ADJUSTMENT_INVALID:      "INV-703",
  INV_SUPPLIER_NOT_FOUND:      "INV-704",
  INV_REORDER_POINT_INVALID:   "INV-705",
  INV_CATEGORY_NOT_FOUND:      "INV-706",
  INV_BARCODE_CONFLICT:        "INV-707",
  INV_BUNDLE_INVALID:          "INV-708",
  INV_VALUATION_FAILED:        "INV-709",

  // ── REPORTING (800–899) ──
  RPT_REPORT_NOT_FOUND:        "RPT-800",
  RPT_DATE_RANGE_INVALID:      "RPT-801",
  RPT_EXPORT_FAILED:           "RPT-802",
  RPT_AGGREGATION_FAILED:      "RPT-803",
  RPT_SCHEDULE_INVALID:        "RPT-804",

  // ── PROCUREMENT (900–949) ──
  PROC_PO_NOT_FOUND:           "PROC-900",
  PROC_SUPPLIER_INVALID:       "PROC-901",
  PROC_APPROVAL_PENDING:       "PROC-902",
  PROC_BUDGET_EXCEEDED:        "PROC-903",
  PROC_RECEIPT_MISMATCH:       "PROC-904",

  // ── PROMOTIONS (950–979) ──
  PROMO_INVALID:               "PROMO-950",
  PROMO_EXPIRED:               "PROMO-951",
  PROMO_USAGE_LIMIT_REACHED:   "PROMO-952",
  PROMO_NOT_APPLICABLE:        "PROMO-953",
  PROMO_CONFLICT:              "PROMO-954",

  // ── ADMINISTRATION (980–999) ──
  ADM_ACTION_FAILED:           "ADM-980",
  ADM_TENANT_NOT_FOUND:        "ADM-981",
  ADM_USER_NOT_FOUND:          "ADM-982",
  ADM_INCIDENT_NOT_FOUND:      "ADM-983",
  ADM_SECRET_NOT_FOUND:        "ADM-984",
  ADM_LICENSE_EXPIRED:         "ADM-985",
  ADM_WORKFLOW_NOT_FOUND:      "ADM-986",
  ADM_CONFIG_NOT_FOUND:        "ADM-987",

  // ─── LEGACY COMPAT (Phase 15.1 aliases) ───────────────────
  /** @deprecated Use AUTH_INVALID_TOKEN */
  AUTH_INVALID_TOKEN_LEGACY:   "AUTH-001",
  /** @deprecated Use SESS_NOT_FOUND */
  SESSION_NOT_FOUND:           "SESSION-001",
  /** @deprecated Use RBAC_UNAUTHORIZED */
  RBAC_UNAUTHORIZED_LEGACY:    "RBAC-001",
  /** @deprecated Use ABAC_POLICY_VIOLATION */
  ABAC_POLICY_VIOLATION_LEGACY:"ABAC-001",
  /** @deprecated Use ADM_ACTION_FAILED */
  ADMIN_ACTION_FAILED:         "ADMIN-001",
} as const;

export type ErrorCode = typeof ERROR_CODES[keyof typeof ERROR_CODES];
