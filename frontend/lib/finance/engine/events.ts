// ─────────────────────────────────────────────────────────────
// Finance Event Bus
// Publishes typed journal postings and ledger adjustments events
// ─────────────────────────────────────────────────────────────

import { FinanceEventType, FinanceEvent } from "../types";

export type FinanceEventHandler = (event: FinanceEvent) => void | Promise<void>;

class FinanceEventBus {
  private handlers = new Map<FinanceEventType, Set<FinanceEventHandler>>();

  public subscribe(type: FinanceEventType, handler: FinanceEventHandler): () => void {
    if (!this.handlers.has(type)) {
      this.handlers.set(type, new Set());
    }
    this.handlers.get(type)!.add(handler);
    return () => this.unsubscribe(type, handler);
  }

  public unsubscribe(type: FinanceEventType, handler: FinanceEventHandler): void {
    const set = this.handlers.get(type);
    if (set) {
      set.delete(handler);
    }
  }

  public emit(type: FinanceEventType, tenantId: string, payload: Record<string, unknown>): void {
    const event: FinanceEvent = {
      type,
      timestamp: new Date().toISOString(),
      tenantId,
      payload,
    };

    const set = this.handlers.get(type);
    if (set) {
      set.forEach((handler) => {
        try {
          handler(event);
        } catch (e) {
          console.error(`Error running finance event handler for: ${type}`, e);
        }
      });
    }
  }
}

export const financeEventBus = new FinanceEventBus();
export { FinanceEventBus };
