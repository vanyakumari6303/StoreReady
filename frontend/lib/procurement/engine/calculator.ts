// ─────────────────────────────────────────────────────────────
// Procurement Engine Calculator
// Pure functions for PO totals, taxes, shipping, and discounts
// ─────────────────────────────────────────────────────────────

import { PurchaseOrder, POLineItem, LedgerEntry, LedgerEntryType } from "../types";
import { ProcurementEngineConfig } from "./config";
import { roundToTwo, generateId } from "./helpers";

/**
 * Calculates the subtotal from PO line items.
 */
export function calculateSubtotal(lineItems: POLineItem[]): number {
  return roundToTwo(
    lineItems.reduce((sum, item) => sum + item.unitCost * item.quantity, 0)
  );
}

/**
 * Calculates tax amount from subtotal and tax rate.
 */
export function calculateTax(subtotal: number, taxRate: number): number {
  return roundToTwo((subtotal * taxRate) / 100);
}

/**
 * Calculates the complete PO financial summary.
 * Returns a new PO object with updated totals — does not mutate input.
 */
export function calculatePOTotals(po: PurchaseOrder): PurchaseOrder {
  const subtotal = calculateSubtotal(po.lineItems);
  const discountedSubtotal = roundToTwo(subtotal - (po.discountAmount || 0) - (po.rebateAmount || 0));
  const taxRate = po.taxRate ?? ProcurementEngineConfig.defaultTaxRate;
  const taxAmount = calculateTax(discountedSubtotal, taxRate);
  const totalAmount = roundToTwo(discountedSubtotal + taxAmount + (po.shippingCost || 0));

  return {
    ...po,
    subtotal,
    taxRate,
    taxAmount,
    totalAmount,
  };
}

/**
 * Calculates outstanding quantities for a PO after goods receipts.
 */
export function calculateOutstandingQuantities(
  lineItems: POLineItem[]
): { productId: string; ordered: number; received: number; remaining: number; outstanding: number }[] {
  return lineItems.map((item) => {
    const received = item.receivedQuantity || 0;
    const rejected = item.rejectedQuantity || 0;
    const damaged = item.damagedQuantity || 0;
    const remaining = Math.max(0, item.quantity - received - rejected - damaged);
    return {
      productId: item.productId,
      ordered: item.quantity,
      received,
      remaining,
      outstanding: remaining,
    };
  });
}

/**
 * Generates ledger entries for a completed procurement transaction.
 * These are business records only — no accounting logic is implemented.
 */
export function generateLedgerEntries(
  tenantId: string,
  po: PurchaseOrder,
  grnId?: string,
  invoiceId?: string
): LedgerEntry[] {
  const entries: LedgerEntry[] = [];
  const now = new Date().toISOString();

  // Inventory Increase (Debit)
  entries.push({
    id: generateId("ledger"),
    tenantId,
    purchaseOrderId: po.id,
    grnId,
    invoiceId,
    entryType: "INVENTORY_INCREASE",
    debitAmount: po.subtotal,
    creditAmount: 0,
    description: `Inventory increase for PO ${po.poNumber}`,
    referenceNumber: po.poNumber,
    createdAt: now,
  });

  // Accounts Payable (Credit)
  entries.push({
    id: generateId("ledger"),
    tenantId,
    purchaseOrderId: po.id,
    grnId,
    invoiceId,
    entryType: "ACCOUNTS_PAYABLE",
    debitAmount: 0,
    creditAmount: po.totalAmount,
    description: `Accounts payable for PO ${po.poNumber}`,
    referenceNumber: po.poNumber,
    createdAt: now,
  });

  // Purchase Discount (if applicable)
  if (po.discountAmount > 0) {
    entries.push({
      id: generateId("ledger"),
      tenantId,
      purchaseOrderId: po.id,
      grnId,
      invoiceId,
      entryType: "PURCHASE_DISCOUNT",
      debitAmount: 0,
      creditAmount: po.discountAmount,
      description: `Purchase discount for PO ${po.poNumber}`,
      referenceNumber: po.poNumber,
      createdAt: now,
    });
  }

  // Supplier Rebate (if applicable)
  if (po.rebateAmount > 0) {
    entries.push({
      id: generateId("ledger"),
      tenantId,
      purchaseOrderId: po.id,
      grnId,
      invoiceId,
      entryType: "SUPPLIER_REBATE",
      debitAmount: 0,
      creditAmount: po.rebateAmount,
      description: `Supplier rebate applied for PO ${po.poNumber}`,
      referenceNumber: po.poNumber,
      createdAt: now,
    });
  }

  // Shipping Cost (Debit)
  if (po.shippingCost > 0) {
    entries.push({
      id: generateId("ledger"),
      tenantId,
      purchaseOrderId: po.id,
      grnId,
      invoiceId,
      entryType: "SHIPPING_COST",
      debitAmount: po.shippingCost,
      creditAmount: 0,
      description: `Shipping cost for PO ${po.poNumber}`,
      referenceNumber: po.poNumber,
      createdAt: now,
    });
  }

  // GST Input Credit
  if (po.taxAmount > 0) {
    entries.push({
      id: generateId("ledger"),
      tenantId,
      purchaseOrderId: po.id,
      grnId,
      invoiceId,
      entryType: "GST_INPUT_CREDIT",
      debitAmount: po.taxAmount,
      creditAmount: 0,
      description: `GST input credit for PO ${po.poNumber} (${po.taxRate}%)`,
      referenceNumber: po.poNumber,
      createdAt: now,
    });
  }

  return entries;
}
