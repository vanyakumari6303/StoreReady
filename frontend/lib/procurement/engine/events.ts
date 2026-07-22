// ─────────────────────────────────────────────────────────────
// Procurement Event Bus
// Typed pub/sub for procurement lifecycle events
// ─────────────────────────────────────────────────────────────

import { ProcurementEventType } from "../types";

export interface ProcurementEvent {
  type: ProcurementEventType;
  timestamp: string;
  tenantId: string;
  payload: Record<string, unknown>;
}

export type ProcurementEventHandler = (event: ProcurementEvent) => void | Promise<void>;

class ProcurementEventBus {
  private handlers = new Map<ProcurementEventType, Set<ProcurementEventHandler>>();

  public subscribe(type: ProcurementEventType, handler: ProcurementEventHandler): () => void {
    if (!this.handlers.has(type)) {
      this.handlers.set(type, new Set());
    }
    this.handlers.get(type)!.add(handler);
    return () => this.unsubscribe(type, handler);
  }

  public unsubscribe(type: ProcurementEventType, handler: ProcurementEventHandler): void {
    const set = this.handlers.get(type);
    if (set) {
      set.delete(handler);
    }
  }

  public emit(type: ProcurementEventType, tenantId: string, payload: Record<string, unknown>): void {
    const event: ProcurementEvent = {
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
          console.error(`Error executing procurement event handler for: ${type}`, e);
        }
      });
    }
  }

  public getHandlerCount(type: ProcurementEventType): number {
    return this.handlers.get(type)?.size || 0;
  }
}

export const procurementEventBus = new ProcurementEventBus();
export { ProcurementEventBus };
