/**
 * StoreReady Local Storage Keys Registry
 *
 * Centralizes all key declarations and versioning policies used across the frontend application.
 * Swap these tags or append namespaces for multiple environments.
 */

export const STORAGE_KEYS = {
  // CRM Modules
  crmProfile: "storeready_crm_loyalty_v1",
  crmActivities: "storeready_crm_activity_v1",
  crmNotifications: "storeready_crm_notifications_v1",

  // Analytics Layout
  analyticsWidgetLayout: "sr_widget_layout_v1",

  // Store Builder Onboarding Wizard
  wizardActiveStep: "storeready_wizard_active_step_v1",
  wizardSelectedTemplate: "storeready_wizard_selected_template_v1",
  wizardConfigDetails: "storeready_wizard_config_details_v1",
  wizardBankDetails: "storeready_wizard_bank_details_v1",
  wizardRecentImports: "storeready_wizard_recent_imports_v1",
  onboardCategory: "storeready_onboard_category_v1",

  // Session & Authentication
  authApiUrl: "auth_api_url",
  authToken: "auth_token",
  authTenantId: "auth_tenant",
  authCurrency: "auth_currency",
  authUserRole: "auth_user_role",

  // Procurement Module (Milestone 10)
  procurementSuppliers: "storeready_procurement_suppliers_v1",
  procurementPurchaseOrders: "storeready_procurement_purchase_orders_v1",
  procurementGRN: "storeready_procurement_grn_v1",
  procurementInvoices: "storeready_procurement_invoices_v1",
  procurementMatches: "storeready_procurement_matches_v1",
  procurementLedger: "storeready_procurement_ledger_v1",
  procurementHistory: "storeready_procurement_history_v1",

  // POS Module (Milestone 11)
  posSessions: "storeready_pos_sessions_v1",
  posReceipts: "storeready_pos_receipts_v1",
  posOfflineQueue: "storeready_pos_offline_queue_v1",
  posHistory: "storeready_pos_history_v1",

  // Finance Module (Milestone 13)
  financeAccounts: "storeready_finance_accounts_v1",
  financeJournals: "storeready_finance_journals_v1",
  financeLedger: "storeready_finance_ledger_v1",
  financePeriods: "storeready_finance_periods_v1",

  // Reporting Module (Milestone 14)
  reportingSnapshots: "storeready_reporting_snapshots_v1",

  // Admin Module (Milestone 15)
  adminUsers: "storeready_admin_users_v1",
  adminRoles: "storeready_admin_roles_v1",
  adminSessions: "storeready_admin_sessions_v1",
  adminAuditLogs: "storeready_admin_audit_v1",
  adminApiKeys: "storeready_admin_apikeys_v1",
  adminFeatureFlags: "storeready_admin_flags_v1",
  adminPasswordPolicy: "storeready_admin_password_policy_v1",
  adminSettings: "storeready_admin_settings_v1",

  // Miscellaneous Cache
  dashboardRecentImports: "recent_imports",
};
