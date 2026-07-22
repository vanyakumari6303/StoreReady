// ─────────────────────────────────────────────────────────────
// POS Offline Queue Manager
// Handles queue state transitions for sync-ready offline sales
// ─────────────────────────────────────────────────────────────

import { PendingTransaction, PosTransactionContext } from "../types";
import { generateId } from "./helpers";

export class PosOfflineQueueManager {
  /**
   * Enqueues a transaction context for offline synchronization.
   */
  public createPendingTransaction(
    tenantId: string,
    context: PosTransactionContext
  ): PendingTransaction {
    return {
      id: generateId("tx"),
      tenantId,
      context,
      status: "queued",
      queuedAt: new Date().toISOString(),
      retryCount: 0,
    };
  }

  /**
   * Updates transition states for synchronization runs.
   */
  public transitionState(
    tx: PendingTransaction,
    status: PendingTransaction["status"],
    error?: string
  ): PendingTransaction {
    return {
      ...tx,
      status,
      errorMessage: error,
      retryCount: status === "failed" ? tx.retryCount + 1 : tx.retryCount,
    };
  }
}

export const posOfflineQueueManager = new PosOfflineQueueManager();
