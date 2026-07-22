// ─────────────────────────────────────────────────────────────
// Finance Accounting Constants
// Account groupings, tax classifications, period statuses
// ─────────────────────────────────────────────────────────────

import { AccountCategory, PeriodStatus } from "../types";

export const ACCOUNT_CATEGORIES: Record<
  AccountCategory,
  { label: string; positiveBalance: "debit" | "credit"; color: string }
> = {
  asset: { label: "Assets (Debit Balance)", positiveBalance: "debit", color: "#2563eb" },
  liability: { label: "Liabilities (Credit Balance)", positiveBalance: "credit", color: "#dc2626" },
  equity: { label: "Equity Owners (Credit Balance)", positiveBalance: "credit", color: "#d97706" },
  revenue: { label: "Sales Revenue (Credit Balance)", positiveBalance: "credit", color: "#059669" },
  expense: { label: "Operating Expenses (Debit Balance)", positiveBalance: "debit", color: "#7c3aed" },
};

export const PERIOD_STATUS_LABELS: Record<PeriodStatus, string> = {
  open: "Active Accounting Period Open",
  closed: "Period Closed — Pending Final Auditing",
  locked: "Period Locked — Safe from Mutation Modifications",
};
