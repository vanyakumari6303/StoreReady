// ─────────────────────────────────────────────────────────────
// POS Engine Configuration
// Standard definitions for taxes, cash float, and print formats
// ─────────────────────────────────────────────────────────────

export const PosEngineConfig = {
  version: "1.0.0",

  // Default tax rate (GST 18%)
  defaultTaxRate: 18,

  // Default currency
  defaultCurrency: "INR",

  // Cash float default parameters
  cashSession: {
    defaultOpeningFloat: 2000,
    maxFloatLimit: 50000,
  },

  // Key numbering patterns
  invoicePrefix: "INV",
  receiptPrefix: "REC",
  sessionPrefix: "SES",

  // Offline queue settings
  offline: {
    maxRetries: 5,
    autoRetryIntervalMs: 30000,
  },

  // Limits
  maxCartItems: 200,
};
