// ─────────────────────────────────────────────────────────────
// StoreReady Core — Centralized Storage Key Registry
// All localStorage keys declared here. Pattern: storeready_<module>_<entity>_v<N>
// ─────────────────────────────────────────────────────────────

export const STORAGE_KEYS = {
  // ── Admin module ──
  ADMIN_USERS:              "storeready_admin_users_v1",
  ADMIN_ROLES:              "storeready_admin_roles_v1",
  ADMIN_SESSIONS:           "storeready_admin_sessions_v1",
  ADMIN_API_KEYS:           "storeready_admin_api_keys_v1",
  ADMIN_AUDIT_LOGS:         "storeready_admin_audit_v1",
  ADMIN_AUDIT_CHAIN:        "storeready_admin_audit_chain_v1",
  ADMIN_SECRETS:            "storeready_admin_secrets_v1",
  ADMIN_INCIDENTS:          "storeready_admin_security_incidents_v1",
  ADMIN_LICENSES:           "storeready_admin_licenses_v1",
  ADMIN_LICENSE_USAGE:      "storeready_admin_licenses_v1_usage",
  ADMIN_WORKFLOWS:          "storeready_admin_workflows_v1",
  ADMIN_CONFIG:             "storeready_admin_config_v1",
  ADMIN_CONFIG_HISTORY:     "storeready_admin_config_history_v1",
  ADMIN_PASSWORD_POLICY:    "storeready_admin_password_policy_v1",
  ADMIN_STORES:             "storeready_admin_stores_v1",
  ADMIN_TENANTS:            "storeready_admin_tenants_v1",
  ADMIN_FEATURE_FLAGS:      "storeready_admin_feature_flags_v1",

  // ── CRM module ──
  CRM_PROFILES:             "storeready_crm_loyalty_v1",
  CRM_ACTIVITIES:           "storeready_crm_activity_v1",
  CRM_HISTORY:              "storeready_crm_history_v1",

  // ── Finance module ──
  FINANCE_JOURNALS:         "storeready_finance_journals_v1",
  FINANCE_ACCOUNTS:         "storeready_finance_accounts_v1",
  FINANCE_PERIODS:          "storeready_finance_periods_v1",

  // ── POS module ──
  POS_TRANSACTIONS:         "storeready_pos_transactions_v1",
  POS_SESSIONS:             "storeready_pos_sessions_v1",
  POS_SHIFTS:               "storeready_pos_shifts_v1",

  // ── Inventory module ──
  INV_PRODUCTS:             "storeready_inventory_products_v1",
  INV_CATEGORIES:           "storeready_inventory_categories_v1",
  INV_SUPPLIERS:            "storeready_inventory_suppliers_v1",
  INV_ADJUSTMENTS:          "storeready_inventory_adjustments_v1",
  INV_TRANSFERS:            "storeready_inventory_transfers_v1",

  // ── Reporting module ──
  RPT_REPORTS:              "storeready_reporting_reports_v1",
  RPT_SCHEDULES:            "storeready_reporting_schedules_v1",

  // ── Procurement module ──
  PROC_PURCHASE_ORDERS:     "storeready_procurement_po_v1",
  PROC_SUPPLIERS:           "storeready_procurement_suppliers_v1",

  // ── Promotions module ──
  PROMO_CAMPAIGNS:          "storeready_promotions_campaigns_v1",
  PROMO_COUPONS:            "storeready_promotions_coupons_v1",

  // ── Auth/Security module ──
  SEC_REFRESH_TOKENS:       "storeready_security_refresh_v1",
  SEC_CSRF_TOKENS:          "storeready_security_csrf_v1",

  // ── Core/Platform ──
  PLATFORM_FEATURE_FLAGS:   "storeready_platform_flags_v1",
  PLATFORM_SETTINGS:        "storeready_platform_settings_v1",
} as const;

export type StorageKey = typeof STORAGE_KEYS[keyof typeof STORAGE_KEYS];
