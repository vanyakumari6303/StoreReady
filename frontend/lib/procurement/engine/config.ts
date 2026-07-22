// ─────────────────────────────────────────────────────────────
// Procurement Engine Configuration
// Tolerances, approval thresholds, and engine version
// ─────────────────────────────────────────────────────────────

import { ApprovalThreshold } from "../types";

export const ProcurementEngineConfig = {
  version: "1.0.0",

  // Default GST rate (18%)
  defaultTaxRate: 18,

  // Default currency
  defaultCurrency: "INR",

  // Three-Way Matching Tolerances
  matching: {
    priceVarianceTolerancePercent: 5,    // 5% max price difference
    quantityVarianceTolerancePercent: 0, // 0% — exact match required
    taxVarianceTolerancePercent: 2,      // 2% max tax difference
    totalVarianceTolerancePercent: 5,    // 5% max total difference
  },

  // Approval Chain Thresholds (ascending order)
  approvalThresholds: [
    { maxAmount: 50000, requiredRoles: ["Manager"] },
    { maxAmount: 500000, requiredRoles: ["Manager", "Finance"] },
    { maxAmount: Infinity, requiredRoles: ["Manager", "Finance", "Procurement Head"] },
  ] as ApprovalThreshold[],

  // Supplier defaults
  supplier: {
    defaultPaymentTerms: "NET_30" as const,
    defaultCreditLimit: 100000,
    defaultLeadTimeDays: 7,
    maxRating: 5,
    minRating: 1,
  },

  // PO number formatting
  poNumberPrefix: "PO",
  grnNumberPrefix: "GRN",
  invoiceNumberPrefix: "INV",
  supplierIdPrefix: "sup",

  // Performance limits
  maxLineItemsPerPO: 100,
  maxHistoryEntries: 10000,
};
