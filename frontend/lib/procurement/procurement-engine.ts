// ─────────────────────────────────────────────────────────────
// StoreReady Milestone 10 — Procurement Engine
// Single Source of Truth for all procurement workflows
// ─────────────────────────────────────────────────────────────

import {
  PurchaseOrder,
  GoodsReceiptNote,
  ThreeWayMatchResult,
  LedgerEntry,
  SupplierInvoice,
  IProcurementRepository,
  IProcurementEngine,
  ProcurementEngineResult,
  ProcurementAnalyticsResult,
  ProcurementTimeRange,
  SupplierPerformanceKPIs,
  GRNLineItem,
} from "./types";
import { ProcurementEngineConfig } from "./engine/config";
import {
  validatePurchaseOrder,
  validateGoodsReceipt,
  validatePOStatusTransition,
} from "./engine/validators";
import { calculatePOTotals, generateLedgerEntries } from "./engine/calculator";
import { executeThreeWayMatch } from "./engine/matching";
import {
  canApprove,
  createApprovalEntry,
  isFullyApproved,
  getRequiredApprovalChain,
} from "./engine/approval";
import { calculateProcurementAnalytics, calculateSupplierKPIs } from "./engine/analytics";
import { procurementEventBus } from "./engine/events";
import { generateId, generateSequentialNumber, generateProcessingId, deepClone } from "./engine/helpers";
import { LocalProcurementRepository } from "./procurement-repository";

export interface ProcurementEngineDependencies {
  repository: IProcurementRepository;
  config: typeof ProcurementEngineConfig;
}

export class ProcurementEngine implements IProcurementEngine {
  private repository: IProcurementRepository;
  private config: typeof ProcurementEngineConfig;

  constructor(deps: ProcurementEngineDependencies) {
    this.repository = deps.repository;
    this.config = deps.config;
  }

  // ─────────────────────────────────────────────────────────
  // Purchase Order Operations
  // ─────────────────────────────────────────────────────────

  public async createPurchaseOrder(
    tenantId: string,
    partial: Partial<PurchaseOrder>
  ): Promise<ProcurementEngineResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    // 1. Validate tenant
    if (!tenantId) {
      return this.errorResult(["Tenant ID is required."]);
    }

    // 2. Validate supplier
    const supplier = partial.supplierId
      ? await this.repository.getSupplierById(tenantId, partial.supplierId)
      : null;

    if (partial.supplierId && !supplier) {
      return this.errorResult(["Supplier not found."]);
    }

    // Generate PO number
    const existingPOs = await this.repository.getAllPurchaseOrders(tenantId);
    const existingNumbers = existingPOs.map((po) => po.poNumber);
    const poNumber = generateSequentialNumber(this.config.poNumberPrefix, existingNumbers);

    // Build PO
    const po: PurchaseOrder = {
      id: generateId("po"),
      tenantId,
      poNumber,
      supplierId: partial.supplierId || "",
      supplierName: supplier?.name || partial.supplierName || "",
      warehouseId: partial.warehouseId,
      status: "draft",
      lineItems: partial.lineItems || [],
      subtotal: 0,
      taxRate: partial.taxRate ?? this.config.defaultTaxRate,
      taxAmount: 0,
      shippingCost: partial.shippingCost || 0,
      discountAmount: partial.discountAmount || 0,
      rebateAmount: 0,
      totalAmount: 0,
      expectedDeliveryDate: partial.expectedDeliveryDate,
      approvalHistory: [],
      internalNotes: partial.internalNotes,
      attachments: partial.attachments || [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: partial.createdBy,
      version: 1,
    };

    // 3. Validate PO
    const validation = validatePurchaseOrder(po, supplier);
    if (!validation.valid) {
      return this.errorResult(validation.errors);
    }
    warnings.push(...validation.warnings);

    // 4. Calculate totals
    const calculated = calculatePOTotals(po);

    // 5. Save
    const saved = await this.repository.savePurchaseOrder(tenantId, calculated);

    return {
      success: true,
      purchaseOrder: saved,
      ledgerEntries: [],
      inventoryUpdates: [],
      errors,
      warnings,
    };
  }

  public calculatePOTotals(po: PurchaseOrder): PurchaseOrder {
    return calculatePOTotals(po);
  }

  public async submitForApproval(
    tenantId: string,
    poId: string
  ): Promise<ProcurementEngineResult> {
    const po = await this.repository.getPurchaseOrderById(tenantId, poId);
    if (!po) return this.errorResult(["Purchase order not found."]);

    const transition = validatePOStatusTransition(po.status, "pending_approval");
    if (!transition.valid) return this.errorResult(transition.errors);

    po.status = "pending_approval";
    const saved = await this.repository.savePurchaseOrder(tenantId, po);

    await this.repository.logEvent(
      tenantId, poId, "purchase_order", "UPDATED",
      `PO ${po.poNumber} submitted for approval. Required chain: ${getRequiredApprovalChain(po.totalAmount).join(" → ")}`
    );

    return { success: true, purchaseOrder: saved, ledgerEntries: [], inventoryUpdates: [], errors: [], warnings: [] };
  }

  public async approvePurchaseOrder(
    tenantId: string,
    poId: string,
    approverRole: string,
    approverName: string,
    comment?: string
  ): Promise<ProcurementEngineResult> {
    const po = await this.repository.getPurchaseOrderById(tenantId, poId);
    if (!po) return this.errorResult(["Purchase order not found."]);

    const approval = canApprove(po, approverRole);
    if (!approval.allowed) return this.errorResult([approval.reason!]);

    // Add approval entry
    po.approvalHistory.push(createApprovalEntry(approverRole, approverName, "approved", comment));

    // Check if fully approved
    if (isFullyApproved(po)) {
      po.status = "approved";
      procurementEventBus.emit("PO_APPROVED", tenantId, { id: po.id, poNumber: po.poNumber });
      await this.repository.logEvent(tenantId, poId, "purchase_order", "APPROVED", `PO ${po.poNumber} fully approved.`);
    }

    const saved = await this.repository.savePurchaseOrder(tenantId, po);
    return { success: true, purchaseOrder: saved, ledgerEntries: [], inventoryUpdates: [], errors: [], warnings: [] };
  }

  public async rejectPurchaseOrder(
    tenantId: string,
    poId: string,
    approverRole: string,
    approverName: string,
    reason: string
  ): Promise<ProcurementEngineResult> {
    const po = await this.repository.getPurchaseOrderById(tenantId, poId);
    if (!po) return this.errorResult(["Purchase order not found."]);

    if (po.status !== "pending_approval") {
      return this.errorResult(["Only POs pending approval can be rejected."]);
    }

    po.approvalHistory.push(createApprovalEntry(approverRole, approverName, "rejected", reason));
    po.status = "cancelled";

    procurementEventBus.emit("PO_REJECTED", tenantId, { id: po.id, poNumber: po.poNumber, reason });
    await this.repository.logEvent(tenantId, poId, "purchase_order", "REJECTED", `PO ${po.poNumber} rejected by ${approverRole}: ${reason}`);

    const saved = await this.repository.savePurchaseOrder(tenantId, po);
    return { success: true, purchaseOrder: saved, ledgerEntries: [], inventoryUpdates: [], errors: [], warnings: [] };
  }

  // ─────────────────────────────────────────────────────────
  // Goods Receipt Operations
  // ─────────────────────────────────────────────────────────

  public async processGoodsReceipt(
    tenantId: string,
    partial: Partial<GoodsReceiptNote>
  ): Promise<ProcurementEngineResult> {
    // 1. Validate tenant
    if (!tenantId) return this.errorResult(["Tenant ID is required."]);

    // 2. Validate PO exists
    const po = partial.purchaseOrderId
      ? await this.repository.getPurchaseOrderById(tenantId, partial.purchaseOrderId)
      : null;
    if (!po) return this.errorResult(["Associated purchase order not found."]);

    // 3. Validate GRN
    const validation = validateGoodsReceipt(partial, po);
    if (!validation.valid) return this.errorResult(validation.errors);

    // 4. Idempotency check
    const processingId = partial.processingId || generateProcessingId();
    const alreadyProcessed = await this.repository.isGRNProcessed(tenantId, processingId);
    if (alreadyProcessed) {
      return this.errorResult(["This goods receipt has already been processed (duplicate processingId)."]);
    }

    // 5. Build GRN
    const existingGRNs = await this.repository.getAllGoodsReceipts(tenantId);
    const existingNumbers = existingGRNs.map((g) => g.grnNumber);
    const grnNumber = generateSequentialNumber(this.config.grnNumberPrefix, existingNumbers);

    const receivedItems: GRNLineItem[] = (partial.receivedItems || []).map((item) => ({
      ...item,
      acceptedQuantity: Math.max(0, item.receivedQuantity - item.rejectedQuantity - item.damagedQuantity),
    }));

    // Determine GRN status
    const allFullyReceived = po.lineItems.every((poItem) => {
      const grnItem = receivedItems.find((gi) => gi.productId === poItem.productId);
      return grnItem ? grnItem.acceptedQuantity >= poItem.quantity : false;
    });

    const grn: GoodsReceiptNote = {
      id: generateId("grn"),
      tenantId,
      grnNumber,
      purchaseOrderId: po.id,
      poNumber: po.poNumber,
      supplierId: po.supplierId,
      supplierName: po.supplierName,
      warehouseId: partial.warehouseId || po.warehouseId,
      status: allFullyReceived ? "completed" : "partial",
      receivedItems,
      receivedAt: new Date().toISOString(),
      processingId,
      processedAt: new Date().toISOString(),
      processedBy: partial.processedBy || "System Administrator",
      inventoryUpdated: false,
      internalNotes: partial.internalNotes,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      version: 1,
    };

    // 6. Update PO received quantities
    const updatedPO = deepClone(po);
    receivedItems.forEach((grnItem) => {
      const poItem = updatedPO.lineItems.find((li) => li.productId === grnItem.productId);
      if (poItem) {
        poItem.receivedQuantity = (poItem.receivedQuantity || 0) + grnItem.acceptedQuantity;
        poItem.rejectedQuantity = (poItem.rejectedQuantity || 0) + grnItem.rejectedQuantity;
        poItem.damagedQuantity = (poItem.damagedQuantity || 0) + grnItem.damagedQuantity;
      }
    });

    // Update PO status
    const poFullyReceived = updatedPO.lineItems.every(
      (item) => (item.receivedQuantity || 0) >= item.quantity
    );
    updatedPO.status = poFullyReceived ? "received" : "partially_received";
    if (poFullyReceived) {
      updatedPO.actualDeliveryDate = new Date().toISOString();
    }

    // 7. Calculate inventory updates (accepted quantities only)
    const inventoryUpdates = receivedItems
      .filter((item) => item.acceptedQuantity > 0)
      .map((item) => ({
        productId: item.productId,
        quantityAdded: item.acceptedQuantity,
      }));

    grn.inventoryUpdated = inventoryUpdates.length > 0;

    // 8. Generate ledger entries
    const ledgerEntries = generateLedgerEntries(tenantId, updatedPO, grn.id);

    // 9. Save everything
    const savedGRN = await this.repository.saveGoodsReceipt(tenantId, grn);
    await this.repository.savePurchaseOrder(tenantId, updatedPO);

    // Save ledger entries
    for (const entry of ledgerEntries) {
      await this.repository.saveLedgerEntry(tenantId, entry);
    }

    // 10. Emit events
    const grnEventType = allFullyReceived ? "GRN_COMPLETED" : "GRN_PARTIAL";
    procurementEventBus.emit(grnEventType, tenantId, { id: grn.id, grnNumber, poNumber: po.poNumber });

    if (inventoryUpdates.length > 0) {
      procurementEventBus.emit("INVENTORY_UPDATED", tenantId, { grnId: grn.id, updates: inventoryUpdates });
    }

    if (poFullyReceived) {
      procurementEventBus.emit("PO_RECEIVED", tenantId, { id: po.id, poNumber: po.poNumber });
    }

    // 11. Log audit
    await this.repository.logEvent(
      tenantId, grn.id, "grn", "RECEIVED",
      `GRN ${grnNumber} processed for PO ${po.poNumber}. Accepted: ${inventoryUpdates.reduce((s, u) => s + u.quantityAdded, 0)} units.`
    );

    return {
      success: true,
      purchaseOrder: updatedPO,
      goodsReceipt: savedGRN,
      ledgerEntries,
      inventoryUpdates,
      errors: [],
      warnings: validation.warnings,
    };
  }

  // ─────────────────────────────────────────────────────────
  // Three-Way Matching
  // ─────────────────────────────────────────────────────────

  public async executeThreeWayMatch(
    tenantId: string,
    poId: string,
    grnId: string,
    invoiceId: string
  ): Promise<ThreeWayMatchResult> {
    const po = await this.repository.getPurchaseOrderById(tenantId, poId);
    if (!po) throw new Error("Purchase order not found.");

    const grn = await this.repository.getGoodsReceiptById(tenantId, grnId);
    if (!grn) throw new Error("Goods receipt not found.");

    const invoice = await this.repository.getInvoiceById(tenantId, invoiceId);
    if (!invoice) throw new Error("Supplier invoice not found.");

    const result = executeThreeWayMatch(po, grn, invoice);
    await this.repository.saveMatchResult(tenantId, result);

    const eventType = result.status === "matched" || result.status === "discrepancy_resolved"
      ? "INVOICE_MATCHED"
      : "INVOICE_FAILED";
    procurementEventBus.emit(eventType, tenantId, {
      matchId: result.id,
      poNumber: po.poNumber,
      status: result.status,
      discrepancyCount: result.discrepancies.length,
    });

    await this.repository.logEvent(
      tenantId, result.id, "match", "MATCHED",
      `Three-way match ${result.status}: PO ${po.poNumber}, GRN ${grn.grnNumber}, Invoice ${invoice.invoiceNumber}`
    );

    return result;
  }

  // ─────────────────────────────────────────────────────────
  // Analytics
  // ─────────────────────────────────────────────────────────

  public async calculateAnalytics(
    tenantId: string,
    timeRange: ProcurementTimeRange
  ): Promise<ProcurementAnalyticsResult> {
    const suppliers = await this.repository.getAllSuppliers(tenantId);
    const purchaseOrders = await this.repository.getAllPurchaseOrders(tenantId);
    const goodsReceipts = await this.repository.getAllGoodsReceipts(tenantId);
    const invoices = await this.repository.getAllInvoices(tenantId);
    const matchResults = await this.repository.getAllMatchResults(tenantId);

    return calculateProcurementAnalytics(
      suppliers,
      purchaseOrders,
      goodsReceipts,
      invoices,
      matchResults,
      timeRange
    );
  }

  public async calculateSupplierPerformance(
    tenantId: string,
    supplierId: string
  ): Promise<SupplierPerformanceKPIs> {
    const supplier = await this.repository.getSupplierById(tenantId, supplierId);
    if (!supplier) throw new Error("Supplier not found.");

    const purchaseOrders = await this.repository.getAllPurchaseOrders(tenantId);
    const goodsReceipts = await this.repository.getAllGoodsReceipts(tenantId);
    const invoices = await this.repository.getAllInvoices(tenantId);
    const matchResults = await this.repository.getAllMatchResults(tenantId);

    return calculateSupplierKPIs(supplier, purchaseOrders, goodsReceipts, invoices, matchResults);
  }

  // ─────────────────────────────────────────────────────────
  // Export / Import
  // ─────────────────────────────────────────────────────────

  public async exportProcurementData(tenantId: string): Promise<string> {
    return this.repository.exportJson(tenantId);
  }

  public async importProcurementData(tenantId: string, data: string): Promise<boolean> {
    return this.repository.importJson(tenantId, data);
  }

  // ─────────────────────────────────────────────────────────
  // Helpers
  // ─────────────────────────────────────────────────────────

  private errorResult(errors: string[]): ProcurementEngineResult {
    return {
      success: false,
      ledgerEntries: [],
      inventoryUpdates: [],
      errors,
      warnings: [],
    };
  }
}

// ───── Factory Helper ─────

export function createProcurementEngine(
  overrides?: Partial<ProcurementEngineDependencies>
): ProcurementEngine {
  return new ProcurementEngine({
    repository: overrides?.repository || new LocalProcurementRepository(),
    config: overrides?.config || ProcurementEngineConfig,
  });
}
