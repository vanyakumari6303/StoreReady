// ─────────────────────────────────────────────────────────────
// Procurement Benchmark Sandbox
// Performance simulation for stress testing
// ─────────────────────────────────────────────────────────────

import { PurchaseOrder, POLineItem, EnterpriseSupplier } from "../types";
import { generateId, generateSequentialNumber } from "./helpers";
import { calculatePOTotals } from "./calculator";
import { ProcurementEngineConfig } from "./config";

export interface ProcurementBenchmarkReport {
  runs: number;
  totalDurationMs: number;
  averageLatencyMs: number;
  purchaseOrdersGenerated: number;
  suppliersGenerated: number;
  calculationsPerformed: number;
}

/**
 * Generates synthetic suppliers for benchmark testing.
 */
function generateSyntheticSuppliers(count: number, tenantId: string): EnterpriseSupplier[] {
  const suppliers: EnterpriseSupplier[] = [];
  const now = new Date().toISOString();

  for (let i = 0; i < count; i++) {
    suppliers.push({
      id: generateId("sup"),
      tenantId,
      name: `Benchmark Supplier ${i + 1}`,
      category: `Category ${(i % 5) + 1}`,
      contactName: `Contact ${i + 1}`,
      contactEmail: `supplier${i + 1}@benchmark.test`,
      phone: `+91-9${String(i).padStart(9, "0")}`,
      address: { street: `${i + 1} Test Street`, city: "Test City", state: "Test State", zip: "110001" },
      gstNumber: `22AAAAA${String(i).padStart(4, "0")}A1Z5`,
      panNumber: `AAAAA${String(i).padStart(4, "0")}A`,
      paymentTerms: "NET_30",
      creditLimit: 500000,
      currency: "INR",
      bankDetails: { bankName: "Test Bank", accountNumber: `10${String(i).padStart(8, "0")}`, ifscCode: "TEST0000001" },
      rating: Math.min(5, Math.max(1, (i % 5) + 1)),
      isPreferred: i % 3 === 0,
      leadTimeDays: 5 + (i % 10),
      status: "active",
      tags: ["benchmark"],
      createdAt: now,
      updatedAt: now,
      version: 1,
    });
  }

  return suppliers;
}

/**
 * Generates synthetic POs for benchmark testing.
 */
function generateSyntheticPOs(count: number, tenantId: string, suppliers: EnterpriseSupplier[]): PurchaseOrder[] {
  const pos: PurchaseOrder[] = [];
  const now = new Date().toISOString();
  const existingNumbers: string[] = [];

  for (let i = 0; i < count; i++) {
    const supplier = suppliers[i % suppliers.length];
    const poNumber = generateSequentialNumber(ProcurementEngineConfig.poNumberPrefix, existingNumbers);
    existingNumbers.push(poNumber);

    const lineItemCount = 3 + (i % 8);
    const lineItems: POLineItem[] = [];
    for (let j = 0; j < lineItemCount; j++) {
      lineItems.push({
        id: generateId("li"),
        productId: `prod_${j}`,
        productName: `Product ${j + 1}`,
        quantity: 10 + (j * 5),
        unitCost: 100 + (j * 50),
        receivedQuantity: 0,
        rejectedQuantity: 0,
        damagedQuantity: 0,
      });
    }

    const po: PurchaseOrder = {
      id: generateId("po"),
      tenantId,
      poNumber,
      supplierId: supplier.id,
      supplierName: supplier.name,
      status: "draft",
      lineItems,
      subtotal: 0,
      taxRate: ProcurementEngineConfig.defaultTaxRate,
      taxAmount: 0,
      shippingCost: 500,
      discountAmount: 0,
      rebateAmount: 0,
      totalAmount: 0,
      approvalHistory: [],
      attachments: [],
      createdAt: now,
      updatedAt: now,
      version: 1,
    };

    pos.push(calculatePOTotals(po));
  }

  return pos;
}

/**
 * Runs a benchmark simulation.
 */
export function runProcurementBenchmark(
  runs: number = 100,
  tenantId: string = "benchmark_tenant"
): ProcurementBenchmarkReport {
  const startTime = performance.now();

  const suppliers = generateSyntheticSuppliers(50, tenantId);
  const pos = generateSyntheticPOs(runs, tenantId, suppliers);

  // Recalculate all PO totals
  let calculationsPerformed = 0;
  pos.forEach((po) => {
    calculatePOTotals(po);
    calculationsPerformed++;
  });

  const totalDurationMs = Math.round(performance.now() - startTime);

  return {
    runs,
    totalDurationMs,
    averageLatencyMs: runs > 0 ? Math.round(totalDurationMs / runs) : 0,
    purchaseOrdersGenerated: pos.length,
    suppliersGenerated: suppliers.length,
    calculationsPerformed,
  };
}
