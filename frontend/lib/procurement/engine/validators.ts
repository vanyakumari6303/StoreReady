// ─────────────────────────────────────────────────────────────
// Procurement Engine Validators
// Pure validation functions for POs, GRNs, suppliers, and invoices
// ─────────────────────────────────────────────────────────────

import {
  EnterpriseSupplier,
  PurchaseOrder,
  GoodsReceiptNote,
  SupplierInvoice,
  POLineItem,
} from "../types";
import { ProcurementEngineConfig } from "./config";
import { PO_STATUS_TRANSITIONS, SUPPLIER_STATUS_TRANSITIONS } from "./constants";

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

// ───── Supplier Validation ─────

export function validateSupplier(supplier: Partial<EnterpriseSupplier>): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!supplier.name || supplier.name.trim().length === 0) {
    errors.push("Supplier name is required.");
  }
  if (!supplier.contactEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supplier.contactEmail)) {
    errors.push("A valid contact email is required.");
  }
  if (!supplier.gstNumber || supplier.gstNumber.trim().length < 15) {
    warnings.push("GST number should be at least 15 characters.");
  }
  if (!supplier.panNumber || supplier.panNumber.trim().length < 10) {
    warnings.push("PAN number should be 10 characters.");
  }
  if (supplier.creditLimit !== undefined && supplier.creditLimit < 0) {
    errors.push("Credit limit cannot be negative.");
  }
  if (supplier.rating !== undefined) {
    const { minRating, maxRating } = ProcurementEngineConfig.supplier;
    if (supplier.rating < minRating || supplier.rating > maxRating) {
      errors.push(`Supplier rating must be between ${minRating} and ${maxRating}.`);
    }
  }
  if (supplier.leadTimeDays !== undefined && supplier.leadTimeDays < 0) {
    errors.push("Lead time cannot be negative.");
  }

  return { valid: errors.length === 0, errors, warnings };
}

// ───── Purchase Order Validation ─────

export function validatePurchaseOrder(po: Partial<PurchaseOrder>, supplier: EnterpriseSupplier | null): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!po.supplierId) {
    errors.push("Supplier is required for a purchase order.");
  }
  if (supplier && supplier.status === "archived") {
    errors.push("Cannot create a purchase order for an archived supplier.");
  }
  if (supplier && supplier.status === "inactive") {
    warnings.push("This supplier is currently inactive.");
  }
  if (!po.lineItems || po.lineItems.length === 0) {
    errors.push("At least one line item is required.");
  }
  if (po.lineItems && po.lineItems.length > ProcurementEngineConfig.maxLineItemsPerPO) {
    errors.push(`Maximum ${ProcurementEngineConfig.maxLineItemsPerPO} line items allowed per purchase order.`);
  }

  // Validate individual line items
  if (po.lineItems) {
    po.lineItems.forEach((item, idx) => {
      if (item.quantity <= 0) {
        errors.push(`Line item ${idx + 1}: Quantity must be greater than 0.`);
      }
      if (item.unitCost < 0) {
        errors.push(`Line item ${idx + 1}: Unit cost cannot be negative.`);
      }
    });
  }

  // Check credit limit
  if (supplier && po.totalAmount !== undefined && po.totalAmount > supplier.creditLimit) {
    warnings.push(`PO total (₹${po.totalAmount.toLocaleString()}) exceeds supplier credit limit (₹${supplier.creditLimit.toLocaleString()}).`);
  }

  return { valid: errors.length === 0, errors, warnings };
}

// ───── PO Status Transition Validation ─────

export function validatePOStatusTransition(
  currentStatus: PurchaseOrder["status"],
  nextStatus: PurchaseOrder["status"]
): ValidationResult {
  const allowed = PO_STATUS_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(nextStatus)) {
    return {
      valid: false,
      errors: [`Invalid status transition: ${currentStatus} → ${nextStatus}`],
      warnings: [],
    };
  }
  return { valid: true, errors: [], warnings: [] };
}

// ───── Supplier Status Transition Validation ─────

export function validateSupplierStatusTransition(
  currentStatus: EnterpriseSupplier["status"],
  nextStatus: EnterpriseSupplier["status"]
): ValidationResult {
  const allowed = SUPPLIER_STATUS_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(nextStatus)) {
    return {
      valid: false,
      errors: [`Invalid supplier status transition: ${currentStatus} → ${nextStatus}`],
      warnings: [],
    };
  }
  return { valid: true, errors: [], warnings: [] };
}

// ───── GRN Validation ─────

export function validateGoodsReceipt(
  grn: Partial<GoodsReceiptNote>,
  po: PurchaseOrder | null
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!grn.purchaseOrderId) {
    errors.push("A purchase order reference is required.");
  }
  if (po && po.status === "cancelled") {
    errors.push("Cannot receive goods against a cancelled purchase order.");
  }
  if (po && po.status === "draft") {
    errors.push("Cannot receive goods against a draft purchase order.");
  }
  if (po && po.status === "pending_approval") {
    errors.push("Cannot receive goods against a purchase order pending approval.");
  }
  if (!grn.receivedItems || grn.receivedItems.length === 0) {
    errors.push("At least one received item is required.");
  }

  if (grn.receivedItems) {
    grn.receivedItems.forEach((item, idx) => {
      if (item.receivedQuantity < 0) {
        errors.push(`Item ${idx + 1}: Received quantity cannot be negative.`);
      }
      if (item.rejectedQuantity < 0) {
        errors.push(`Item ${idx + 1}: Rejected quantity cannot be negative.`);
      }
      if (item.damagedQuantity < 0) {
        errors.push(`Item ${idx + 1}: Damaged quantity cannot be negative.`);
      }
      const totalProcessed = item.receivedQuantity + item.rejectedQuantity + item.damagedQuantity;
      if (totalProcessed > item.orderedQuantity) {
        warnings.push(`Item ${idx + 1}: Total processed (${totalProcessed}) exceeds ordered quantity (${item.orderedQuantity}).`);
      }
    });
  }

  return { valid: errors.length === 0, errors, warnings };
}

// ───── Invoice Validation ─────

export function validateInvoice(invoice: Partial<SupplierInvoice>): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!invoice.invoiceNumber || invoice.invoiceNumber.trim().length === 0) {
    errors.push("Invoice number is required.");
  }
  if (!invoice.purchaseOrderId) {
    errors.push("Purchase order reference is required.");
  }
  if (!invoice.lineItems || invoice.lineItems.length === 0) {
    errors.push("At least one line item is required.");
  }
  if (invoice.totalAmount !== undefined && invoice.totalAmount < 0) {
    errors.push("Invoice total cannot be negative.");
  }

  return { valid: errors.length === 0, errors, warnings };
}
