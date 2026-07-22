// ─────────────────────────────────────────────────────────────
// Procurement Analytics Engine
// Supplier KPIs, spend analytics, and performance scoring
// ─────────────────────────────────────────────────────────────

import {
  EnterpriseSupplier,
  PurchaseOrder,
  GoodsReceiptNote,
  SupplierInvoice,
  ThreeWayMatchResult,
  SupplierPerformanceKPIs,
  ProcurementAnalyticsResult,
  ProcurementTimeRange,
} from "../types";
import { roundToTwo, daysBetween } from "./helpers";

/**
 * Filters entities by time range.
 */
function filterByTimeRange<T extends { createdAt: string }>(
  items: T[],
  timeRange: ProcurementTimeRange
): T[] {
  const now = new Date();
  let startDate: Date;

  switch (timeRange) {
    case "today":
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      break;
    case "7d":
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case "30d":
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      break;
    case "90d":
      startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
      break;
    case "quarter":
      startDate = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
      break;
    case "year":
      startDate = new Date(now.getFullYear(), 0, 1);
      break;
    case "allTime":
    default:
      return items;
  }

  return items.filter((item) => new Date(item.createdAt) >= startDate);
}

/**
 * Calculates performance KPIs for a single supplier.
 */
export function calculateSupplierKPIs(
  supplier: EnterpriseSupplier,
  purchaseOrders: PurchaseOrder[],
  goodsReceipts: GoodsReceiptNote[],
  invoices: SupplierInvoice[],
  matchResults: ThreeWayMatchResult[]
): SupplierPerformanceKPIs {
  const supplierPOs = purchaseOrders.filter((po) => po.supplierId === supplier.id);
  const supplierGRNs = goodsReceipts.filter((grn) => grn.supplierId === supplier.id);
  const supplierInvoices = invoices.filter((inv) => inv.supplierId === supplier.id);

  // On-Time Delivery %
  const deliveredPOs = supplierPOs.filter((po) => po.actualDeliveryDate && po.expectedDeliveryDate);
  const onTimePOs = deliveredPOs.filter(
    (po) => new Date(po.actualDeliveryDate!) <= new Date(po.expectedDeliveryDate!)
  );
  const onTimeDeliveryPercent = deliveredPOs.length > 0
    ? roundToTwo((onTimePOs.length / deliveredPOs.length) * 100)
    : 100;

  // Average Lead Time
  const leadTimes = deliveredPOs.map((po) =>
    daysBetween(po.createdAt, po.actualDeliveryDate!)
  );
  const averageLeadTimeDays = leadTimes.length > 0
    ? roundToTwo(leadTimes.reduce((s, d) => s + d, 0) / leadTimes.length)
    : supplier.leadTimeDays;

  // Fill Rate: accepted / ordered
  let totalOrdered = 0;
  let totalAccepted = 0;
  let totalDamaged = 0;
  let totalRejected = 0;

  supplierGRNs.forEach((grn) => {
    grn.receivedItems.forEach((item) => {
      totalOrdered += item.orderedQuantity;
      totalAccepted += item.acceptedQuantity;
      totalDamaged += item.damagedQuantity;
      totalRejected += item.rejectedQuantity;
    });
  });

  const fillRate = totalOrdered > 0 ? roundToTwo((totalAccepted / totalOrdered) * 100) : 100;
  const damageRate = totalOrdered > 0 ? roundToTwo((totalDamaged / totalOrdered) * 100) : 0;
  const rejectionRate = totalOrdered > 0 ? roundToTwo((totalRejected / totalOrdered) * 100) : 0;

  // Invoice Accuracy
  const supplierMatches = matchResults.filter((m) =>
    supplierPOs.some((po) => po.id === m.purchaseOrderId)
  );
  const matchedCount = supplierMatches.filter((m) => m.status === "matched").length;
  const invoiceAccuracy = supplierMatches.length > 0
    ? roundToTwo((matchedCount / supplierMatches.length) * 100)
    : 100;

  // Average Purchase Cost
  const totalSpend = supplierPOs
    .filter((po) => po.status !== "draft" && po.status !== "cancelled")
    .reduce((sum, po) => sum + po.totalAmount, 0);
  const completedPOCount = supplierPOs.filter(
    (po) => po.status === "received" || po.status === "closed"
  ).length;
  const averagePurchaseCost = completedPOCount > 0 ? roundToTwo(totalSpend / completedPOCount) : 0;

  // Supplier Score (weighted composite, 0–100)
  const score = roundToTwo(
    onTimeDeliveryPercent * 0.25 +
    fillRate * 0.25 +
    invoiceAccuracy * 0.20 +
    (100 - damageRate) * 0.15 +
    (100 - rejectionRate) * 0.15
  );

  return {
    supplierId: supplier.id,
    supplierName: supplier.name,
    onTimeDeliveryPercent,
    averageLeadTimeDays,
    fillRate,
    damageRate,
    rejectionRate,
    invoiceAccuracy,
    averagePurchaseCost,
    totalProcurementSpend: roundToTwo(totalSpend),
    supplierScore: Math.min(100, Math.max(0, score)),
  };
}

/**
 * Calculates aggregate procurement analytics.
 */
export function calculateProcurementAnalytics(
  suppliers: EnterpriseSupplier[],
  purchaseOrders: PurchaseOrder[],
  goodsReceipts: GoodsReceiptNote[],
  invoices: SupplierInvoice[],
  matchResults: ThreeWayMatchResult[],
  timeRange: ProcurementTimeRange
): ProcurementAnalyticsResult {
  const filteredPOs = filterByTimeRange(purchaseOrders, timeRange);
  const filteredGRNs = filterByTimeRange(goodsReceipts, timeRange);

  const activeSuppliers = suppliers.filter((s) => s.status === "active");
  const activePOs = filteredPOs.filter((po) => po.status !== "cancelled" && po.status !== "draft");
  const openPOs = filteredPOs.filter((po) =>
    ["pending_approval", "approved", "sent", "partially_received"].includes(po.status)
  );
  const delayedPOs = filteredPOs.filter(
    (po) =>
      po.expectedDeliveryDate &&
      new Date(po.expectedDeliveryDate) < new Date() &&
      !["received", "closed", "cancelled"].includes(po.status)
  );

  const totalSpend = activePOs.reduce((sum, po) => sum + po.totalAmount, 0);

  // Average Lead Time across all delivered POs
  const deliveredPOs = filteredPOs.filter((po) => po.actualDeliveryDate);
  const avgLeadTime = deliveredPOs.length > 0
    ? roundToTwo(
        deliveredPOs.reduce((sum, po) => sum + daysBetween(po.createdAt, po.actualDeliveryDate!), 0) /
          deliveredPOs.length
      )
    : 0;

  // Average PO Cycle Time (creation to close/receive)
  const closedPOs = filteredPOs.filter(
    (po) => po.status === "closed" || po.status === "received"
  );
  const avgCycleTime = closedPOs.length > 0
    ? roundToTwo(
        closedPOs.reduce((sum, po) => sum + daysBetween(po.createdAt, po.updatedAt), 0) /
          closedPOs.length
      )
    : 0;

  // Approval Turnaround
  const approvedPOs = filteredPOs.filter(
    (po) => po.approvalHistory.some((a) => a.status === "approved")
  );
  const approvalTurnaround = approvedPOs.length > 0
    ? roundToTwo(
        approvedPOs.reduce((sum, po) => {
          const firstApproval = po.approvalHistory.find((a) => a.status === "approved");
          return sum + (firstApproval ? daysBetween(po.createdAt, firstApproval.timestamp) : 0);
        }, 0) / approvedPOs.length
      )
    : 0;

  // Receiving Efficiency
  const completedGRNs = filteredGRNs.filter((g) => g.status === "completed");
  const receivingEfficiency = filteredGRNs.length > 0
    ? roundToTwo((completedGRNs.length / filteredGRNs.length) * 100)
    : 100;

  // Cost Savings (discount + rebate totals)
  const costSavings = activePOs.reduce(
    (sum, po) => sum + (po.discountAmount || 0) + (po.rebateAmount || 0),
    0
  );
  const rebateSavings = activePOs.reduce((sum, po) => sum + (po.rebateAmount || 0), 0);

  // Fill Rate & Damage Rate (aggregate)
  let totalOrdered = 0;
  let totalAccepted = 0;
  let totalDamaged = 0;
  filteredGRNs.forEach((grn) => {
    grn.receivedItems.forEach((item) => {
      totalOrdered += item.orderedQuantity;
      totalAccepted += item.acceptedQuantity;
      totalDamaged += item.damagedQuantity;
    });
  });
  const fillRate = totalOrdered > 0 ? roundToTwo((totalAccepted / totalOrdered) * 100) : 100;
  const damageRate = totalOrdered > 0 ? roundToTwo((totalDamaged / totalOrdered) * 100) : 0;

  // Invoice Variance
  const matchedInvoices = matchResults.filter((m) => m.status === "matched");
  const invoiceVariance = matchResults.length > 0
    ? roundToTwo(((matchResults.length - matchedInvoices.length) / matchResults.length) * 100)
    : 0;

  // Outstanding Liabilities
  const outstandingLiabilities = openPOs.reduce((sum, po) => sum + po.totalAmount, 0);

  // ───── Chart Data ─────

  // Spend by Supplier
  const spendBySupplierMap = new Map<string, number>();
  activePOs.forEach((po) => {
    const current = spendBySupplierMap.get(po.supplierName) || 0;
    spendBySupplierMap.set(po.supplierName, current + po.totalAmount);
  });
  const spendBySupplier = Array.from(spendBySupplierMap.entries())
    .map(([name, value]) => ({ name, value: roundToTwo(value) }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 10);

  // Spend by Category
  const spendByCategoryMap = new Map<string, number>();
  activePOs.forEach((po) => {
    po.lineItems.forEach((item) => {
      const cat = item.categoryId || "Uncategorized";
      const current = spendByCategoryMap.get(cat) || 0;
      spendByCategoryMap.set(cat, current + item.unitCost * item.quantity);
    });
  });
  const spendByCategory = Array.from(spendByCategoryMap.entries())
    .map(([name, value]) => ({ name, value: roundToTwo(value) }))
    .sort((a, b) => b.value - a.value);

  // Purchase Frequency (monthly)
  const purchaseFrequencyMap = new Map<string, number>();
  filteredPOs.forEach((po) => {
    const month = po.createdAt.substring(0, 7); // YYYY-MM
    purchaseFrequencyMap.set(month, (purchaseFrequencyMap.get(month) || 0) + 1);
  });
  const purchaseFrequency = Array.from(purchaseFrequencyMap.entries())
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date));

  // Lead Time Trend
  const leadTimeTrendMap = new Map<string, { total: number; count: number }>();
  deliveredPOs.forEach((po) => {
    const month = po.createdAt.substring(0, 7);
    const days = daysBetween(po.createdAt, po.actualDeliveryDate!);
    const entry = leadTimeTrendMap.get(month) || { total: 0, count: 0 };
    entry.total += days;
    entry.count += 1;
    leadTimeTrendMap.set(month, entry);
  });
  const leadTimeTrend = Array.from(leadTimeTrendMap.entries())
    .map(([date, { total, count }]) => ({ date, days: roundToTwo(total / count) }))
    .sort((a, b) => a.date.localeCompare(b.date));

  // Supplier Score Trend
  const topSuppliers = activeSuppliers
    .map((s) => calculateSupplierKPIs(s, purchaseOrders, goodsReceipts, invoices, matchResults))
    .sort((a, b) => b.supplierScore - a.supplierScore)
    .slice(0, 10);

  const supplierScoreTrend = topSuppliers.map((s) => ({
    name: s.supplierName,
    score: s.supplierScore,
  }));

  return {
    kpis: {
      totalSuppliers: suppliers.length,
      activeSuppliers: activeSuppliers.length,
      totalPOs: filteredPOs.length,
      openPOs: openPOs.length,
      delayedPOs: delayedPOs.length,
      totalSpend: roundToTwo(totalSpend),
      averageLeadTime: avgLeadTime,
      averagePOCycleTime: avgCycleTime,
      approvalTurnaroundTime: approvalTurnaround,
      receivingEfficiency,
      costSavings: roundToTwo(costSavings),
      rebateSavings: roundToTwo(rebateSavings),
      fillRate,
      damageRate,
      invoiceVariance,
      outstandingLiabilities: roundToTwo(outstandingLiabilities),
    },
    charts: {
      spendBySupplier,
      spendByCategory,
      purchaseFrequency,
      leadTimeTrend,
      supplierScoreTrend,
    },
    topSuppliers,
  };
}
