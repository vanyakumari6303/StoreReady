// ─────────────────────────────────────────────────────────────
// StoreReady Milestone 11 — Point of Sale (POS) Terminal
// Core Types and Interface Definitions
// ─────────────────────────────────────────────────────────────

import { Customer, SalesOrder, Product } from "@/types/api";

// ───── Checkout State Machine ─────
export type CheckoutStatus =
  | "building_cart"
  | "validating"
  | "pricing"
  | "awaiting_payment"
  | "processing_payment"
  | "completed"
  | "cancelled"
  | "failed";

// ───── POS Models ─────

export interface PosCartItem {
  productId: string;
  barcode: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  discount: number;       // Discount amount calculated by PromotionEngine
  tax: number;            // GST amount calculated by TaxProvider
  subtotal: number;       // (unitPrice * quantity) - discount + tax
  categoryId?: string;
  brandId?: string;
  supplierId?: string;
}

export interface PosSession {
  id: string;
  tenantId: string;
  cashierId: string;
  cashierName: string;
  status: "open" | "closed";
  openedAt: string;
  closedAt?: string;
  openingFloat: number;
  closingFloat?: number;
  salesCount: number;
  totalSales: number;
}

export interface PaymentRequest {
  method: "cash" | "card" | "upi" | "wallet" | "split" | "razorpay";
  amount: number;
  transactionReference?: string;
}

export interface PosTransactionContext {
  tenantId: string;
  transactionId: string;   // Unique transaction identifier
  processingId: string;    // Idempotency token to prevent double checkout execution
  session: PosSession;
  customer?: { id: string; name: string; walletBalance?: number; loyaltyPoints?: number };
  cart: PosCartItem[];
  payments: PaymentRequest[];
  useWallet: boolean;
  useLoyalty: boolean;
  status: CheckoutStatus;
  checkoutMode: "POS" | "SELF_CHECKOUT";
  isOffline: boolean;
  date: string;
}

export interface CheckoutStepTrace {
  step: string;
  before: number;
  after: number;
  description: string;
}

export interface PosCheckoutResult {
  success: boolean;
  invoiceNumber: string;
  receiptNumber: string;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  walletDeduction: number;
  finalTotal: number;
  paymentDetails: { method: string; amount: number }[];
  changeDue: number;
  executionTrace: CheckoutStepTrace[];
  errors: string[];
  warnings: string[];
  isSimulation?: boolean;
  metadata: {
    checkoutTimeMs: number;
    promotionTimeMs: number;
    paymentTimeMs: number;
    inventoryTimeMs: number;
    repositoryReads: number;
  };
}

// ───── Offline Queue Types ─────

export type OfflineQueueStatus = "queued" | "syncing" | "completed" | "failed";

export interface PendingTransaction {
  id: string;
  tenantId: string;
  context: PosTransactionContext;
  status: OfflineQueueStatus;
  queuedAt: string;
  retryCount: number;
  errorMessage?: string;
}

// ───── Future Types Envelopes (Types Only) ─────

export type RefundStatus = "pending" | "approved" | "completed" | "failed";

export interface RefundWorkflow {
  id: string;
  tenantId: string;
  originalInvoiceNumber: string;
  refundItems: { productId: string; quantity: number; unitPrice: number; reason: string }[];
  totalRefundAmount: number;
  paymentMethod: "cash" | "card" | "upi" | "wallet";
  cashierId: string;
  status: RefundStatus;
  createdAt: string;
  completedAt?: string;
}

export interface GiftCard {
  id: string;
  code: string;
  initialAmount: number;
  currentAmount: number;
  status: "active" | "redeemed" | "expired";
  expiresAt: string;
}

export interface StoreCredit {
  id: string;
  customerId: string;
  amount: number;
  reason: string;
  createdAt: string;
}

export interface ParkedCart {
  id: string;
  tenantId: string;
  cashierId: string;
  items: PosCartItem[];
  customerId?: string;
  parkedAt: string;
  label?: string;
}

export interface Layaway {
  id: string;
  customerId: string;
  items: PosCartItem[];
  totalAmount: number;
  depositAmount: number;
  balanceAmount: number;
  dueDate: string;
  status: "active" | "completed" | "defaulted";
}

export interface Quote {
  id: string;
  items: PosCartItem[];
  totalAmount: number;
  expiresAt: string;
}

export type StockReservationStatus = "reserved" | "committed" | "released";

export interface StockReservation {
  id: string;
  productId: string;
  quantity: number;
  status: StockReservationStatus;
  expiresAt: string;
}

export interface CashDrawer {
  drawerId: string;
  currency: string;
  cashBalance: number;
  lastOpenedAt: string;
}

export interface ShiftClosing {
  id: string;
  openedAt: string;
  closedAt: string;
  expectedCash: number;
  actualCash: number;
  difference: number;
}

// ───── Tax & Format Strategy Providers ─────

export interface TaxProvider {
  calculateTax(subtotal: number, rate: number): number;
}

export interface ReceiptLayoutFormatter {
  format(receipt: ReceiptData): string;
}

export interface InvoiceData {
  invoiceNumber: string;
  tenantId: string;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  date: string;
  customerName?: string;
  items: { productName: string; quantity: number; unitPrice: number; total: number }[];
}

export interface InvoiceFormatter {
  format(invoice: InvoiceData): string;
}

export interface ReceiptData {
  receiptNumber: string;
  invoiceNumber: string;
  tenantId: string;
  cashierName: string;
  date: string;
  items: { productName: string; quantity: number; unitPrice: number; subtotal: number }[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  payments: { method: string; amount: number }[];
  changeDue: number;
}

// ───── Repository & Engine Interfaces ─────

export interface PosSessionSummary {
  session: PosSession;
  totalTransactions: number;
  cashSales: number;
  cardSales: number;
  upiSales: number;
  walletSales: number;
}

export interface IPosRepository {
  // Cashier Session
  getActiveSession(tenantId: string, cashierId: string): Promise<PosSession | null>;
  saveSession(tenantId: string, session: PosSession): Promise<PosSession>;
  getSessionSummary(tenantId: string, sessionId: string): Promise<PosSessionSummary | null>;

  // Receipts / Transactions Ledger
  saveReceipt(tenantId: string, receipt: ReceiptData): Promise<ReceiptData>;
  getAllReceipts(tenantId: string): Promise<ReceiptData[]>;

  // Offline Queue Management
  enqueue(tenantId: string, context: PosTransactionContext): Promise<PendingTransaction>;
  resumeOfflineQueue(tenantId: string): Promise<PendingTransaction[]>;
  retryFailedTransaction(tenantId: string, transactionId: string): Promise<boolean>;
  clearCompletedQueue(tenantId: string): Promise<boolean>;
  getPendingTransactions(tenantId: string): Promise<PendingTransaction[]>;

  logEvent(tenantId: string, details: string): Promise<void>;
  subscribe(callback: () => void): () => void;
  unsubscribe(callback: () => void): void;
}

export interface IPosEngine {
  checkout(context: PosTransactionContext): Promise<PosCheckoutResult>;
  simulateCheckout(context: PosTransactionContext): Promise<PosCheckoutResult>;
  calculateAnalytics(tenantId: string): Promise<Record<string, unknown>>;
}

// ───── Ledger compatible types (Types Only) ─────

export interface PosLedgerEntry {
  id: string;
  tenantId: string;
  referenceId: string; // receipt / invoice number
  entryType: "SALES_REVENUE" | "GST_OUTPUT" | "INVENTORY_REDUCTION" | "COGS" | "WALLET_DEDUCTION" | "DISCOUNT_EXPENSE" | "PROMOTION_FUNDING";
  debit: number;
  credit: number;
  timestamp: string;
}

// ───── Event Catalog types ─────

export type PosEventType =
  | "CHECKOUT_STARTED"
  | "PRODUCT_ADDED"
  | "PRODUCT_REMOVED"
  | "PROMOTION_APPLIED"
  | "PAYMENT_STARTED"
  | "PAYMENT_COMPLETED"
  | "INVENTORY_RESERVED"
  | "INVENTORY_COMMITTED"
  | "RECEIPT_GENERATED"
  | "ORDER_CREATED"
  | "CHECKOUT_COMPLETED"
  | "CHECKOUT_FAILED";


export interface PosHistoryEvent {
  id: string;
  tenantId: string;
  eventType: PosEventType;
  timestamp: string;
  sessionId?: string;
  cashierId?: string;
  details: Record<string, unknown>;
}
