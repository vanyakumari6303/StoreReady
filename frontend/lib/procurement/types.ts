// ─────────────────────────────────────────────────────────────
// StoreReady Milestone 10 — Procurement & Supplier Management
// Core Type Definitions
// ─────────────────────────────────────────────────────────────

// ───── Supplier Types ─────

export interface SupplierAddress {
  street: string;
  city: string;
  state: string;
  zip: string;
  country?: string;
}

export interface BankDetails {
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  branchName?: string;
}

export type SupplierStatus = "active" | "inactive" | "archived";

export type PaymentTerms = "COD" | "NET_15" | "NET_30" | "NET_60" | "NET_90";

export interface EnterpriseSupplier {
  id: string;
  tenantId: string;
  name: string;
  category?: string;
  contactName: string;
  contactEmail: string;
  phone: string;
  address: SupplierAddress;
  gstNumber: string;
  panNumber: string;
  paymentTerms: PaymentTerms;
  creditLimit: number;
  currency: string;
  bankDetails: BankDetails;
  rating: number; // 1–5
  isPreferred: boolean;
  leadTimeDays: number;
  status: SupplierStatus;
  tags: string[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
  version: number;
}

// ───── Purchase Order Types ─────

export type PurchaseOrderStatus =
  | "draft"
  | "pending_approval"
  | "approved"
  | "sent"
  | "partially_received"
  | "received"
  | "closed"
  | "cancelled";

export interface POLineItem {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitCost: number;
  receivedQuantity: number;
  rejectedQuantity: number;
  damagedQuantity: number;
  categoryId?: string;
  notes?: string;
}

export interface ApprovalEntry {
  id: string;
  role: string;
  approverName: string;
  status: "pending" | "approved" | "rejected";
  comment?: string;
  timestamp: string;
}

export interface PurchaseOrder {
  id: string;
  tenantId: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  warehouseId?: string;
  status: PurchaseOrderStatus;
  lineItems: POLineItem[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  shippingCost: number;
  discountAmount: number;
  rebateAmount: number;
  totalAmount: number;
  expectedDeliveryDate?: string;
  actualDeliveryDate?: string;
  approvalHistory: ApprovalEntry[];
  internalNotes?: string;
  attachments: string[];
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
  version: number;
}

// ───── Goods Receipt Note (GRN) Types ─────

export type GRNStatus = "draft" | "partial" | "completed" | "failed";

export interface GRNLineItem {
  productId: string;
  productName: string;
  orderedQuantity: number;
  receivedQuantity: number;
  rejectedQuantity: number;
  damagedQuantity: number;
  acceptedQuantity: number;
  reason?: string;
}

export interface GoodsReceiptNote {
  id: string;
  tenantId: string;
  grnNumber: string;
  purchaseOrderId: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  warehouseId?: string;
  status: GRNStatus;
  receivedItems: GRNLineItem[];
  receivedAt: string;
  processingId: string;     // idempotency token
  processedAt?: string;
  processedBy?: string;
  inventoryUpdated: boolean; // tracks whether stock was incremented
  internalNotes?: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  version: number;
}

// ───── Three-Way Matching Types ─────

export type MatchStatus = "matched" | "discrepancy_resolved" | "failed_match" | "pending";

export interface MatchVariance {
  field: string;
  expected: number;
  actual: number;
  variance: number;
  variancePercent: number;
  withinTolerance: boolean;
}

export interface SupplierInvoice {
  id: string;
  tenantId: string;
  invoiceNumber: string;
  purchaseOrderId: string;
  supplierId: string;
  supplierName: string;
  lineItems: { productId: string; quantity: number; unitCost: number }[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  shippingCost: number;
  totalAmount: number;
  invoiceDate: string;
  dueDate: string;
  status: "pending" | "matched" | "disputed" | "paid";
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface ThreeWayMatchResult {
  id: string;
  purchaseOrderId: string;
  grnId: string;
  invoiceId: string;
  status: MatchStatus;
  priceVariances: MatchVariance[];
  quantityVariances: MatchVariance[];
  taxVariance: MatchVariance;
  totalVariance: MatchVariance;
  discrepancies: string[];
  matchedAt: string;
  matchedBy?: string;
}

// ───── Ledger Types ─────

export type LedgerEntryType =
  | "INVENTORY_INCREASE"
  | "ACCOUNTS_PAYABLE"
  | "PURCHASE_DISCOUNT"
  | "SUPPLIER_REBATE"
  | "SHIPPING_COST"
  | "GST_INPUT_CREDIT";

export interface LedgerEntry {
  id: string;
  tenantId: string;
  purchaseOrderId: string;
  grnId?: string;
  invoiceId?: string;
  entryType: LedgerEntryType;
  debitAmount: number;
  creditAmount: number;
  description: string;
  referenceNumber: string;
  createdAt: string;
}

// ───── Approval Config Types ─────

export interface ApprovalThreshold {
  maxAmount: number;
  requiredRoles: string[];
}

// ───── Supplier Performance KPI Types ─────

export interface SupplierPerformanceKPIs {
  supplierId: string;
  supplierName: string;
  onTimeDeliveryPercent: number;
  averageLeadTimeDays: number;
  fillRate: number;
  damageRate: number;
  rejectionRate: number;
  invoiceAccuracy: number;
  averagePurchaseCost: number;
  totalProcurementSpend: number;
  supplierScore: number; // 0–100
}

// ───── Analytics Types ─────

export type ProcurementTimeRange = "today" | "7d" | "30d" | "90d" | "quarter" | "year" | "allTime";

export interface ProcurementAnalyticsResult {
  kpis: {
    totalSuppliers: number;
    activeSuppliers: number;
    totalPOs: number;
    openPOs: number;
    delayedPOs: number;
    totalSpend: number;
    averageLeadTime: number;
    averagePOCycleTime: number;
    approvalTurnaroundTime: number;
    receivingEfficiency: number;
    costSavings: number;
    rebateSavings: number;
    fillRate: number;
    damageRate: number;
    invoiceVariance: number;
    outstandingLiabilities: number;
  };
  charts: {
    spendBySupplier: { name: string; value: number }[];
    spendByCategory: { name: string; value: number }[];
    purchaseFrequency: { date: string; count: number }[];
    leadTimeTrend: { date: string; days: number }[];
    supplierScoreTrend: { name: string; score: number }[];
  };
  topSuppliers: SupplierPerformanceKPIs[];
}

// ───── Audit History Types ─────

export type ProcurementAuditAction =
  | "CREATED"
  | "UPDATED"
  | "ARCHIVED"
  | "DELETED"
  | "APPROVED"
  | "REJECTED"
  | "SENT"
  | "RECEIVED"
  | "CANCELLED"
  | "MATCHED"
  | "DUPLICATED"
  | "IMPORTED"
  | "EXPORTED";

export interface ProcurementHistory {
  id: string;
  entityId: string;
  entityType: "supplier" | "purchase_order" | "grn" | "invoice" | "match";
  action: ProcurementAuditAction;
  timestamp: string;
  details: string;
  performedBy?: string;
}

// ───── Event Bus Types ─────

export type ProcurementEventType =
  | "SUPPLIER_CREATED"
  | "SUPPLIER_UPDATED"
  | "SUPPLIER_ARCHIVED"
  | "PO_CREATED"
  | "PO_UPDATED"
  | "PO_APPROVED"
  | "PO_REJECTED"
  | "PO_SENT"
  | "PO_CANCELLED"
  | "PO_RECEIVED"
  | "GRN_CREATED"
  | "GRN_PARTIAL"
  | "GRN_COMPLETED"
  | "GRN_FAILED"
  | "INVENTORY_UPDATED"
  | "INVOICE_MATCHED"
  | "INVOICE_FAILED"
  | "REBATE_APPLIED";

// ───── Repository Interface ─────

export interface IProcurementRepository {
  // Suppliers
  getAllSuppliers(tenantId: string): Promise<EnterpriseSupplier[]>;
  getSupplierById(tenantId: string, id: string): Promise<EnterpriseSupplier | null>;
  saveSupplier(tenantId: string, supplier: EnterpriseSupplier): Promise<EnterpriseSupplier>;
  archiveSupplier(tenantId: string, id: string): Promise<boolean>;
  deleteSupplier(tenantId: string, id: string): Promise<boolean>;

  // Purchase Orders
  getAllPurchaseOrders(tenantId: string): Promise<PurchaseOrder[]>;
  getPurchaseOrderById(tenantId: string, id: string): Promise<PurchaseOrder | null>;
  savePurchaseOrder(tenantId: string, po: PurchaseOrder): Promise<PurchaseOrder>;
  duplicatePurchaseOrder(tenantId: string, id: string): Promise<PurchaseOrder>;

  // Goods Receipts
  getAllGoodsReceipts(tenantId: string): Promise<GoodsReceiptNote[]>;
  getGoodsReceiptById(tenantId: string, id: string): Promise<GoodsReceiptNote | null>;
  saveGoodsReceipt(tenantId: string, grn: GoodsReceiptNote): Promise<GoodsReceiptNote>;
  isGRNProcessed(tenantId: string, processingId: string): Promise<boolean>;

  // Invoices
  getAllInvoices(tenantId: string): Promise<SupplierInvoice[]>;
  getInvoiceById(tenantId: string, id: string): Promise<SupplierInvoice | null>;
  saveInvoice(tenantId: string, invoice: SupplierInvoice): Promise<SupplierInvoice>;

  // Match Results
  getAllMatchResults(tenantId: string): Promise<ThreeWayMatchResult[]>;
  saveMatchResult(tenantId: string, result: ThreeWayMatchResult): Promise<ThreeWayMatchResult>;

  // Ledger
  getAllLedgerEntries(tenantId: string): Promise<LedgerEntry[]>;
  saveLedgerEntry(tenantId: string, entry: LedgerEntry): Promise<LedgerEntry>;

  // History & Export
  getHistory(tenantId: string, entityId?: string): Promise<ProcurementHistory[]>;
  logEvent(tenantId: string, entityId: string, entityType: ProcurementHistory["entityType"], action: ProcurementAuditAction, details: string): Promise<void>;
  exportJson(tenantId: string): Promise<string>;
  importJson(tenantId: string, data: string): Promise<boolean>;

  // Subscriptions
  subscribe(callback: () => void): () => void;
  unsubscribe(callback: () => void): void;
}

// ───── Engine Interface ─────

export interface ProcurementEngineResult {
  success: boolean;
  purchaseOrder?: PurchaseOrder;
  goodsReceipt?: GoodsReceiptNote;
  matchResult?: ThreeWayMatchResult;
  ledgerEntries: LedgerEntry[];
  inventoryUpdates: { productId: string; quantityAdded: number }[];
  errors: string[];
  warnings: string[];
}

export interface IProcurementEngine {
  // Purchase Order operations
  createPurchaseOrder(tenantId: string, po: Partial<PurchaseOrder>): Promise<ProcurementEngineResult>;
  calculatePOTotals(po: PurchaseOrder): PurchaseOrder;
  submitForApproval(tenantId: string, poId: string): Promise<ProcurementEngineResult>;
  approvePurchaseOrder(tenantId: string, poId: string, approverRole: string, approverName: string, comment?: string): Promise<ProcurementEngineResult>;
  rejectPurchaseOrder(tenantId: string, poId: string, approverRole: string, approverName: string, reason: string): Promise<ProcurementEngineResult>;

  // Goods Receipt operations
  processGoodsReceipt(tenantId: string, grn: Partial<GoodsReceiptNote>): Promise<ProcurementEngineResult>;

  // Three-Way Matching
  executeThreeWayMatch(tenantId: string, poId: string, grnId: string, invoiceId: string): Promise<ThreeWayMatchResult>;

  // Analytics
  calculateAnalytics(tenantId: string, timeRange: ProcurementTimeRange): Promise<ProcurementAnalyticsResult>;
  calculateSupplierPerformance(tenantId: string, supplierId: string): Promise<SupplierPerformanceKPIs>;

  // Export / Import
  exportProcurementData(tenantId: string): Promise<string>;
  importProcurementData(tenantId: string, data: string): Promise<boolean>;
}
