// ─────────────────────────────────────────────────────────────
// StoreReady Milestone 11 — POS Repository (Adopted)
// ─────────────────────────────────────────────────────────────

import {
  PosSession,
  ReceiptData,
  PendingTransaction,
  IPosRepository,
  PosTransactionContext,
  PosSessionSummary,
  PosHistoryEvent,
} from "./types";
import { readFromStorage, writeToStorage, newId, nowISO } from "@/lib/browser-storage";
import { deepClone } from "./engine/helpers";
import { posOfflineQueueManager } from "./engine/queue";

const KEYS = {
  sessions: "storeready_pos_sessions_v1",
  receipts: "storeready_pos_receipts_v1",
  offlineQueue: "storeready_pos_offline_queue_v1",
  history: "storeready_pos_history_v1",
};

export class LocalPosRepository implements IPosRepository {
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
      try { l(); } catch { /* noop */ }
    });
  }

  // ───── Cashier Sessions ─────

  public async getActiveSession(tenantId: string, cashierId: string): Promise<PosSession | null> {
    const all = readFromStorage<PosSession[]>(KEYS.sessions, []);
    return all.find((s) => s.tenantId === tenantId && s.cashierId === cashierId && s.status === "open") || null;
  }

  public async saveSession(tenantId: string, session: PosSession): Promise<PosSession> {
    const all = readFromStorage<PosSession[]>(KEYS.sessions, []);
    const clone = deepClone(session);
    clone.tenantId = tenantId;

    const existingIdx = all.findIndex((s) => s.id === clone.id && s.tenantId === tenantId);
    if (existingIdx !== -1) {
      all[existingIdx] = clone;
      await this.logEvent(tenantId, `Updated cashier session: ${clone.id}`);
    } else {
      clone.openedAt = nowISO();
      all.push(clone);
      await this.logEvent(tenantId, `Opened cashier session: ${clone.id}`);
    }

    writeToStorage(KEYS.sessions, all);
    this.notify();
    return clone;
  }

  public async getSessionSummary(tenantId: string, sessionId: string): Promise<PosSessionSummary | null> {
    const sessions = readFromStorage<PosSession[]>(KEYS.sessions, []);
    const session = sessions.find((s) => s.id === sessionId && s.tenantId === tenantId);
    if (!session) return null;

    const receipts = await this.getAllReceipts(tenantId);
    const sessionReceipts = receipts.filter((r) => r.receiptNumber.includes(sessionId.substring(0, 5)));

    let cashSales = 0;
    let cardSales = 0;
    let upiSales = 0;
    let walletSales = 0;

    sessionReceipts.forEach((r) => {
      r.payments.forEach((p) => {
        const method = p.method.toLowerCase();
        if (method === "cash") cashSales += p.amount;
        if (method === "card") cardSales += p.amount;
        if (method === "upi") upiSales += p.amount;
        if (method === "wallet") walletSales += p.amount;
      });
    });

    return {
      session,
      totalTransactions: sessionReceipts.length,
      cashSales,
      cardSales,
      upiSales,
      walletSales,
    };
  }

  // ───── Receipts Ledger ─────

  public async saveReceipt(tenantId: string, receipt: ReceiptData): Promise<ReceiptData> {
    const all = readFromStorage<ReceiptData[]>(KEYS.receipts, []);
    const clone = deepClone(receipt);
    clone.tenantId = tenantId;
    all.push(clone);
    writeToStorage(KEYS.receipts, all);
    this.notify();
    return clone;
  }

  public async getAllReceipts(tenantId: string): Promise<ReceiptData[]> {
    const all = readFromStorage<ReceiptData[]>(KEYS.receipts, []);
    return all.filter((r) => r.tenantId === tenantId);
  }

  // ───── Offline Transaction Queue ─────

  public async enqueue(tenantId: string, context: PosTransactionContext): Promise<PendingTransaction> {
    const all = readFromStorage<PendingTransaction[]>(KEYS.offlineQueue, []);
    const pending = posOfflineQueueManager.createPendingTransaction(tenantId, context);
    all.push(pending);
    writeToStorage(KEYS.offlineQueue, all);
    await this.logEvent(tenantId, `Enqueued offline transaction ${pending.id}`);
    this.notify();
    return pending;
  }

  public async resumeOfflineQueue(tenantId: string): Promise<PendingTransaction[]> {
    const all = readFromStorage<PendingTransaction[]>(KEYS.offlineQueue, []);
    return all.filter((t) => t.tenantId === tenantId && (t.status === "queued" || t.status === "failed"));
  }

  public async retryFailedTransaction(tenantId: string, transactionId: string): Promise<boolean> {
    const all = readFromStorage<PendingTransaction[]>(KEYS.offlineQueue, []);
    const txIdx = all.findIndex((t) => t.id === transactionId && t.tenantId === tenantId);
    if (txIdx === -1) return false;

    all[txIdx].status = "queued";
    all[txIdx].retryCount = 0;
    writeToStorage(KEYS.offlineQueue, all);
    this.notify();
    return true;
  }

  public async clearCompletedQueue(tenantId: string): Promise<boolean> {
    const all = readFromStorage<PendingTransaction[]>(KEYS.offlineQueue, []);
    const incomplete = all.filter((t) => t.tenantId === tenantId && t.status !== "completed");
    writeToStorage(KEYS.offlineQueue, incomplete);
    this.notify();
    return true;
  }

  public async getPendingTransactions(tenantId: string): Promise<PendingTransaction[]> {
    const all = readFromStorage<PendingTransaction[]>(KEYS.offlineQueue, []);
    return all.filter((t) => t.tenantId === tenantId);
  }

  // ───── Audit Events ─────

  public async logEvent(tenantId: string, details: string): Promise<void> {
    const all = readFromStorage<PosHistoryEvent[]>(KEYS.history, []);
    const event: PosHistoryEvent = {
      id: newId("pevt"),
      tenantId,
      eventType: "CHECKOUT_COMPLETED",
      timestamp: nowISO(),
      details: { message: details },
    };
    all.push(event);
    writeToStorage(KEYS.history, all);
  }

  public getBenchmarkSuite(): unknown { return null; }
}

export const posRepository = new LocalPosRepository();
