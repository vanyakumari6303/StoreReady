// ─────────────────────────────────────────────────────────────
// Procurement Engine Constants
// Status transition matrices, payment terms, and currencies
// ─────────────────────────────────────────────────────────────

import { PurchaseOrderStatus, GRNStatus, SupplierStatus, PaymentTerms } from "../types";

// Purchase Order allowed state transitions
export const PO_STATUS_TRANSITIONS: Record<PurchaseOrderStatus, PurchaseOrderStatus[]> = {
  draft: ["pending_approval", "cancelled"],
  pending_approval: ["approved", "cancelled"],
  approved: ["sent", "cancelled"],
  sent: ["partially_received", "received", "cancelled"],
  partially_received: ["received", "cancelled"],
  received: ["closed"],
  closed: [],
  cancelled: [],
};

// GRN allowed state transitions
export const GRN_STATUS_TRANSITIONS: Record<GRNStatus, GRNStatus[]> = {
  draft: ["partial", "completed", "failed"],
  partial: ["completed", "failed"],
  completed: [],
  failed: [],
};

// Supplier allowed state transitions
export const SUPPLIER_STATUS_TRANSITIONS: Record<SupplierStatus, SupplierStatus[]> = {
  active: ["inactive", "archived"],
  inactive: ["active", "archived"],
  archived: [],
};

// Human-readable status labels
export const PO_STATUS_LABELS: Record<PurchaseOrderStatus, string> = {
  draft: "Draft",
  pending_approval: "Pending Approval",
  approved: "Approved",
  sent: "Sent to Supplier",
  partially_received: "Partially Received",
  received: "Fully Received",
  closed: "Closed",
  cancelled: "Cancelled",
};

export const GRN_STATUS_LABELS: Record<GRNStatus, string> = {
  draft: "Draft",
  partial: "Partial Receipt",
  completed: "Completed",
  failed: "Failed",
};

export const SUPPLIER_STATUS_LABELS: Record<SupplierStatus, string> = {
  active: "Active",
  inactive: "Inactive",
  archived: "Archived",
};

// Status color mapping for UI badges
export const PO_STATUS_COLORS: Record<PurchaseOrderStatus, string> = {
  draft: "#6b7280",
  pending_approval: "#f59e0b",
  approved: "#3b82f6",
  sent: "#8b5cf6",
  partially_received: "#f97316",
  received: "#10b981",
  closed: "#059669",
  cancelled: "#ef4444",
};

export const SUPPLIER_STATUS_COLORS: Record<SupplierStatus, string> = {
  active: "#10b981",
  inactive: "#f59e0b",
  archived: "#6b7280",
};

// Payment terms labels
export const PAYMENT_TERMS_LABELS: Record<PaymentTerms, string> = {
  COD: "Cash on Delivery",
  NET_15: "Net 15 Days",
  NET_30: "Net 30 Days",
  NET_60: "Net 60 Days",
  NET_90: "Net 90 Days",
};

// Supported currencies
export const SUPPORTED_CURRENCIES = [
  { code: "INR", symbol: "₹", name: "Indian Rupee" },
  { code: "USD", symbol: "$", name: "US Dollar" },
  { code: "EUR", symbol: "€", name: "Euro" },
  { code: "GBP", symbol: "£", name: "British Pound" },
] as const;

// Approval roles
export const APPROVAL_ROLES = [
  "Manager",
  "Finance",
  "Procurement Head",
] as const;
