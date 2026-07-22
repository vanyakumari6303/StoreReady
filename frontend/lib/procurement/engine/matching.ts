// ─────────────────────────────────────────────────────────────
// Three-Way Matching Engine
// PO ↔ GRN ↔ Invoice variance detection with tolerances
// ─────────────────────────────────────────────────────────────

import {
  PurchaseOrder,
  GoodsReceiptNote,
  SupplierInvoice,
  ThreeWayMatchResult,
  MatchVariance,
  MatchStatus,
} from "../types";
import { ProcurementEngineConfig } from "./config";
import { generateId, roundToTwo } from "./helpers";

/**
 * Calculates variance between expected and actual values.
 */
function calculateVariance(
  field: string,
  expected: number,
  actual: number,
  tolerancePercent: number
): MatchVariance {
  const variance = roundToTwo(actual - expected);
  const variancePercent = expected === 0 ? (actual === 0 ? 0 : 100) : roundToTwo((Math.abs(variance) / expected) * 100);
  const withinTolerance = variancePercent <= tolerancePercent;

  return {
    field,
    expected,
    actual,
    variance,
    variancePercent,
    withinTolerance,
  };
}

/**
 * Executes three-way matching between a Purchase Order, Goods Receipt, and Supplier Invoice.
 * Returns an immutable match result with all variance calculations.
 */
export function executeThreeWayMatch(
  po: PurchaseOrder,
  grn: GoodsReceiptNote,
  invoice: SupplierInvoice
): ThreeWayMatchResult {
  const config = ProcurementEngineConfig.matching;
  const discrepancies: string[] = [];
  const priceVariances: MatchVariance[] = [];
  const quantityVariances: MatchVariance[] = [];

  // ───── Line-item level matching ─────
  po.lineItems.forEach((poItem) => {
    const grnItem = grn.receivedItems.find((g) => g.productId === poItem.productId);
    const invoiceItem = invoice.lineItems.find((i) => i.productId === poItem.productId);

    // Quantity: PO ordered vs GRN accepted
    if (grnItem) {
      const qtyVariance = calculateVariance(
        `Quantity: ${poItem.productName}`,
        poItem.quantity,
        grnItem.acceptedQuantity,
        config.quantityVarianceTolerancePercent
      );
      quantityVariances.push(qtyVariance);
      if (!qtyVariance.withinTolerance) {
        discrepancies.push(
          `Quantity mismatch for "${poItem.productName}": ordered ${poItem.quantity}, received ${grnItem.acceptedQuantity}`
        );
      }
    } else {
      discrepancies.push(`Product "${poItem.productName}" not found in Goods Receipt.`);
      quantityVariances.push(
        calculateVariance(`Quantity: ${poItem.productName}`, poItem.quantity, 0, config.quantityVarianceTolerancePercent)
      );
    }

    // Price: PO unit cost vs Invoice unit cost
    if (invoiceItem) {
      const priceVariance = calculateVariance(
        `Price: ${poItem.productName}`,
        poItem.unitCost,
        invoiceItem.unitCost,
        config.priceVarianceTolerancePercent
      );
      priceVariances.push(priceVariance);
      if (!priceVariance.withinTolerance) {
        discrepancies.push(
          `Price mismatch for "${poItem.productName}": PO ₹${poItem.unitCost}, Invoice ₹${invoiceItem.unitCost}`
        );
      }
    } else {
      discrepancies.push(`Product "${poItem.productName}" not found in Supplier Invoice.`);
    }
  });

  // ───── Tax level matching ─────
  const taxVariance = calculateVariance(
    "Tax Amount",
    po.taxAmount,
    invoice.taxAmount,
    config.taxVarianceTolerancePercent
  );
  if (!taxVariance.withinTolerance) {
    discrepancies.push(
      `Tax mismatch: PO ₹${po.taxAmount}, Invoice ₹${invoice.taxAmount}`
    );
  }

  // ───── Total level matching ─────
  const totalVariance = calculateVariance(
    "Total Amount",
    po.totalAmount,
    invoice.totalAmount,
    config.totalVarianceTolerancePercent
  );
  if (!totalVariance.withinTolerance) {
    discrepancies.push(
      `Total mismatch: PO ₹${po.totalAmount}, Invoice ₹${invoice.totalAmount}`
    );
  }

  // ───── Determine match status ─────
  const allWithinTolerance =
    priceVariances.every((v) => v.withinTolerance) &&
    quantityVariances.every((v) => v.withinTolerance) &&
    taxVariance.withinTolerance &&
    totalVariance.withinTolerance;

  let status: MatchStatus = "pending";
  if (discrepancies.length === 0 && allWithinTolerance) {
    status = "matched";
  } else if (allWithinTolerance && discrepancies.length > 0) {
    status = "discrepancy_resolved";
  } else {
    status = "failed_match";
  }

  return {
    id: generateId("match"),
    purchaseOrderId: po.id,
    grnId: grn.id,
    invoiceId: invoice.id,
    status,
    priceVariances,
    quantityVariances,
    taxVariance,
    totalVariance,
    discrepancies,
    matchedAt: new Date().toISOString(),
  };
}
