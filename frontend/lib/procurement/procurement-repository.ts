// ─────────────────────────────────────────────────────────────
// StoreReady Milestone 10 — Procurement Repository (Adopted)
// ─────────────────────────────────────────────────────────────

import {
  EnterpriseSupplier,
  PurchaseOrder,
  GoodsReceiptNote,
  SupplierInvoice,
  ThreeWayMatchResult,
  LedgerEntry,
  ProcurementHistory,
  ProcurementAuditAction,
  IProcurementRepository,
} from "./types";
import { readFromStorage, writeToStorage, newId, nowISO } from "@/lib/browser-storage";
import { deepClone } from "./engine/helpers";
import { procurementEventBus } from "./engine/events";

const KEYS = {
  suppliers: "storeready_procurement_suppliers_v1",
  purchaseOrders: "storeready_procurement_purchase_orders_v1",
  goodsReceipts: "storeready_procurement_grn_v1",
  invoices: "storeready_procurement_invoices_v1",
  matches: "storeready_procurement_matches_v1",
  ledger: "storeready_procurement_ledger_v1",
  history: "storeready_procurement_history_v1",
};

export class LocalProcurementRepository implements IProcurementRepository {
  private listeners: (() => void)[] = [];

  public subscribe(callback: () => void): () => void {
    this.listeners.push(callback);
    return () => this.unsubscribe(callback);
  }

  public unsubscribe(callback: () => void): void {
    this.listeners = this.listeners.filter((l) => l !== callback);
  }

  private notify(): void {
    this.listeners.forEach((l) => {
      try {
        l();
      } catch (e) {
        console.error("Procurement listener notification failed", e);
      }
    });
  }

  // ───── Suppliers ─────

  public async getAllSuppliers(tenantId: string): Promise<EnterpriseSupplier[]> {
    const all = readFromStorage<EnterpriseSupplier[]>(KEYS.suppliers, []);
    return all.filter((s) => s.tenantId === tenantId && s.status !== "archived");
  }

  public async getSupplierById(tenantId: string, id: string): Promise<EnterpriseSupplier | null> {
    const all = readFromStorage<EnterpriseSupplier[]>(KEYS.suppliers, []);
    return all.find((s) => s.id === id && s.tenantId === tenantId) || null;
  }

  public async saveSupplier(tenantId: string, supplier: EnterpriseSupplier): Promise<EnterpriseSupplier> {
    const all = readFromStorage<EnterpriseSupplier[]>(KEYS.suppliers, []);
    const clone = deepClone(supplier);
    clone.tenantId = tenantId;
    clone.updatedAt = nowISO();

    const existingIdx = all.findIndex((s) => s.id === clone.id && s.tenantId === tenantId);
    if (existingIdx !== -1) {
      clone.version = (all[existingIdx].version || 1) + 1;
      all[existingIdx] = clone;
      procurementEventBus.emit("SUPPLIER_UPDATED", tenantId, { id: clone.id, name: clone.name });
      await this.logEvent(tenantId, clone.id, "supplier", "UPDATED", `Updated supplier: ${clone.name}`);
    } else {
      clone.createdAt = nowISO();
      clone.version = 1;
      all.push(clone);
      procurementEventBus.emit("SUPPLIER_CREATED", tenantId, { id: clone.id, name: clone.name });
      await this.logEvent(tenantId, clone.id, "supplier", "CREATED", `Created supplier: ${clone.name}`);
    }

    writeToStorage(KEYS.suppliers, all);
    this.notify();
    return clone;
  }

  public async archiveSupplier(tenantId: string, id: string): Promise<boolean> {
    const supplier = await this.getSupplierById(tenantId, id);
    if (!supplier) return false;
    supplier.status = "archived";
    await this.saveSupplier(tenantId, supplier);
    procurementEventBus.emit("SUPPLIER_ARCHIVED", tenantId, { id, name: supplier.name });
    await this.logEvent(tenantId, id, "supplier", "ARCHIVED", `Archived supplier: ${supplier.name}`);
    return true;
  }

  public async deleteSupplier(tenantId: string, id: string): Promise<boolean> {
    return this.archiveSupplier(tenantId, id); // soft delete
  }

  // ───── Purchase Orders ─────

  public async getAllPurchaseOrders(tenantId: string): Promise<PurchaseOrder[]> {
    const all = readFromStorage<PurchaseOrder[]>(KEYS.purchaseOrders, []);
    return all.filter((po) => po.tenantId === tenantId);
  }

  public async getPurchaseOrderById(tenantId: string, id: string): Promise<PurchaseOrder | null> {
    const all = readFromStorage<PurchaseOrder[]>(KEYS.purchaseOrders, []);
    return all.find((po) => po.id === id && po.tenantId === tenantId) || null;
  }

  public async savePurchaseOrder(tenantId: string, po: PurchaseOrder): Promise<PurchaseOrder> {
    const all = readFromStorage<PurchaseOrder[]>(KEYS.purchaseOrders, []);
    const clone = deepClone(po);
    clone.tenantId = tenantId;
    clone.updatedAt = nowISO();

    const existingIdx = all.findIndex((p) => p.id === clone.id && p.tenantId === tenantId);
    if (existingIdx !== -1) {
      clone.version = (all[existingIdx].version || 1) + 1;
      all[existingIdx] = clone;
      procurementEventBus.emit("PO_UPDATED", tenantId, { id: clone.id, poNumber: clone.poNumber });
    } else {
      clone.createdAt = nowISO();
      clone.version = 1;
      all.push(clone);
      procurementEventBus.emit("PO_CREATED", tenantId, { id: clone.id, poNumber: clone.poNumber });
    }

    writeToStorage(KEYS.purchaseOrders, all);
    this.notify();
    return clone;
  }

  public async duplicatePurchaseOrder(tenantId: string, id: string): Promise<PurchaseOrder> {
    const source = await this.getPurchaseOrderById(tenantId, id);
    if (!source) throw new Error("Source purchase order not found.");

    const clone = deepClone(source);
    clone.id = newId("po");
    clone.poNumber = `${source.poNumber}-COPY`;
    clone.status = "draft";
    clone.approvalHistory = [];
    clone.createdAt = nowISO();
    clone.updatedAt = nowISO();
    clone.version = 1;

    // Reset received quantities
    clone.lineItems.forEach((item) => {
      item.receivedQuantity = 0;
      item.rejectedQuantity = 0;
      item.damagedQuantity = 0;
    });

    const all = readFromStorage<PurchaseOrder[]>(KEYS.purchaseOrders, []);
    all.push(clone);
    writeToStorage(KEYS.purchaseOrders, all);

    await this.logEvent(tenantId, clone.id, "purchase_order", "DUPLICATED", `Duplicated from PO: ${source.poNumber}`);
    procurementEventBus.emit("PO_CREATED", tenantId, { id: clone.id, poNumber: clone.poNumber });
    this.notify();
    return clone;
  }

  // ───── Goods Receipts ─────

  public async getAllGoodsReceipts(tenantId: string): Promise<GoodsReceiptNote[]> {
    const all = readFromStorage<GoodsReceiptNote[]>(KEYS.goodsReceipts, []);
    return all.filter((grn) => grn.tenantId === tenantId);
  }

  public async getGoodsReceiptById(tenantId: string, id: string): Promise<GoodsReceiptNote | null> {
    const all = readFromStorage<GoodsReceiptNote[]>(KEYS.goodsReceipts, []);
    return all.find((grn) => grn.id === id && grn.tenantId === tenantId) || null;
  }

  public async saveGoodsReceipt(tenantId: string, grn: GoodsReceiptNote): Promise<GoodsReceiptNote> {
    const all = readFromStorage<GoodsReceiptNote[]>(KEYS.goodsReceipts, []);
    const clone = deepClone(grn);
    clone.tenantId = tenantId;
    clone.updatedAt = nowISO();

    const existingIdx = all.findIndex((g) => g.id === clone.id && g.tenantId === tenantId);
    if (existingIdx !== -1) {
      clone.version = (all[existingIdx].version || 1) + 1;
      all[existingIdx] = clone;
    } else {
      clone.createdAt = nowISO();
      clone.version = 1;
      all.push(clone);
    }

    writeToStorage(KEYS.goodsReceipts, all);
    this.notify();
    return clone;
  }

  public async isGRNProcessed(tenantId: string, processingId: string): Promise<boolean> {
    const all = readFromStorage<GoodsReceiptNote[]>(KEYS.goodsReceipts, []);
    return all.some(
      (grn) => grn.tenantId === tenantId && grn.processingId === processingId && grn.processedAt !== undefined
    );
  }

  // ───── Invoices ─────

  public async getAllInvoices(tenantId: string): Promise<SupplierInvoice[]> {
    const all = readFromStorage<SupplierInvoice[]>(KEYS.invoices, []);
    return all.filter((inv) => inv.tenantId === tenantId);
  }

  public async getInvoiceById(tenantId: string, id: string): Promise<SupplierInvoice | null> {
    const all = readFromStorage<SupplierInvoice[]>(KEYS.invoices, []);
    return all.find((inv) => inv.id === id && inv.tenantId === tenantId) || null;
  }

  public async saveInvoice(tenantId: string, invoice: SupplierInvoice): Promise<SupplierInvoice> {
    const all = readFromStorage<SupplierInvoice[]>(KEYS.invoices, []);
    const clone = deepClone(invoice);
    clone.tenantId = tenantId;
    clone.updatedAt = nowISO();

    const existingIdx = all.findIndex((i) => i.id === clone.id && i.tenantId === tenantId);
    if (existingIdx !== -1) {
      clone.version = (all[existingIdx].version || 1) + 1;
      all[existingIdx] = clone;
    } else {
      clone.createdAt = nowISO();
      clone.version = 1;
      all.push(clone);
    }

    writeToStorage(KEYS.invoices, all);
    this.notify();
    return clone;
  }

  // ───── Match Results ─────

  public async getAllMatchResults(tenantId: string): Promise<ThreeWayMatchResult[]> {
    const all = readFromStorage<ThreeWayMatchResult[]>(KEYS.matches, []);
    // Filter by POs belonging to this tenant
    const tenantPOs = await this.getAllPurchaseOrders(tenantId);
    const poIds = new Set(tenantPOs.map((po) => po.id));
    return all.filter((m) => poIds.has(m.purchaseOrderId));
  }

  public async saveMatchResult(tenantId: string, result: ThreeWayMatchResult): Promise<ThreeWayMatchResult> {
    const all = readFromStorage<ThreeWayMatchResult[]>(KEYS.matches, []);
    const clone = deepClone(result);
    all.push(clone);
    writeToStorage(KEYS.matches, all);
    this.notify();
    return clone;
  }

  // ───── Ledger ─────

  public async getAllLedgerEntries(tenantId: string): Promise<LedgerEntry[]> {
    const all = readFromStorage<LedgerEntry[]>(KEYS.ledger, []);
    return all.filter((entry) => entry.tenantId === tenantId);
  }

  public async saveLedgerEntry(tenantId: string, entry: LedgerEntry): Promise<LedgerEntry> {
    const all = readFromStorage<LedgerEntry[]>(KEYS.ledger, []);
    const clone = deepClone(entry);
    clone.tenantId = tenantId;
    all.push(clone);
    writeToStorage(KEYS.ledger, all);
    return clone;
  }

  // ───── History & Audit ─────

  public async getHistory(tenantId: string, entityId?: string): Promise<ProcurementHistory[]> {
    const all = readFromStorage<ProcurementHistory[]>(KEYS.history, []);
    let filtered = all;
    if (entityId) {
      filtered = all.filter((h) => h.entityId === entityId);
    }
    return filtered.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  public async logEvent(
    tenantId: string,
    entityId: string,
    entityType: ProcurementHistory["entityType"],
    action: ProcurementAuditAction,
    details: string
  ): Promise<void> {
    const all = readFromStorage<ProcurementHistory[]>(KEYS.history, []);
    const event: ProcurementHistory = {
      id: newId("pevt"),
      entityId,
      entityType,
      action,
      timestamp: nowISO(),
      details,
      performedBy: "System Administrator",
    };
    all.push(event);
    writeToStorage(KEYS.history, all);
  }

  // ───── Export / Import ─────

  public async exportJson(tenantId: string): Promise<string> {
    const suppliers = await this.getAllSuppliers(tenantId);
    const purchaseOrders = await this.getAllPurchaseOrders(tenantId);
    const goodsReceipts = await this.getAllGoodsReceipts(tenantId);
    const invoices = await this.getAllInvoices(tenantId);
    const matches = await this.getAllMatchResults(tenantId);
    const ledger = await this.getAllLedgerEntries(tenantId);
    const history = await this.getHistory(tenantId);

    const backup = {
      exportVersion: 1,
      module: "procurement",
      tenantId,
      exportedAt: nowISO(),
      suppliers,
      purchaseOrders,
      goodsReceipts,
      invoices,
      matches,
      ledger,
      history,
    };

    return JSON.stringify(backup, null, 2);
  }

  public async importJson(tenantId: string, data: string): Promise<boolean> {
    try {
      const payload = JSON.parse(data);
      if (!payload || payload.module !== "procurement" || typeof payload.exportVersion !== "number") {
        throw new Error("Invalid procurement import payload structure.");
      }

      if (Array.isArray(payload.suppliers)) {
        const allSuppliers = readFromStorage<EnterpriseSupplier[]>(KEYS.suppliers, []);
        const filtered = allSuppliers.filter((s) => s.tenantId !== tenantId);
        payload.suppliers.forEach((s: EnterpriseSupplier) => {
          s.tenantId = tenantId;
          filtered.push(s);
        });
        writeToStorage(KEYS.suppliers, filtered);
      }

      if (Array.isArray(payload.purchaseOrders)) {
        const allPOs = readFromStorage<PurchaseOrder[]>(KEYS.purchaseOrders, []);
        const filtered = allPOs.filter((po) => po.tenantId !== tenantId);
        payload.purchaseOrders.forEach((po: PurchaseOrder) => {
          po.tenantId = tenantId;
          filtered.push(po);
        });
        writeToStorage(KEYS.purchaseOrders, filtered);
      }

      if (Array.isArray(payload.goodsReceipts)) {
        const allGRNs = readFromStorage<GoodsReceiptNote[]>(KEYS.goodsReceipts, []);
        const filtered = allGRNs.filter((g) => g.tenantId !== tenantId);
        payload.goodsReceipts.forEach((g: GoodsReceiptNote) => {
          g.tenantId = tenantId;
          filtered.push(g);
        });
        writeToStorage(KEYS.goodsReceipts, filtered);
      }

      await this.logEvent(tenantId, "import_action", "supplier", "IMPORTED", `Imported procurement data.`);
      this.notify();
      return true;
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : String(e);
      console.error("Procurement import failed", message);
      throw new Error(`Import validation error: ${message}`);
    }
  }

  public getBenchmarkSuite(): unknown {
    return null;
  }
}
