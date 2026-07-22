// ─────────────────────────────────────────────────────────────
// POS Event Bus
// Typed event registers and subscribers for checkout milestones
// ─────────────────────────────────────────────────────────────

import { PosEventType } from "../types";

export interface PosEvent {
  type: PosEventType;
  timestamp: string;
  tenantId: string;
  payload: Record<string, unknown>;
}

export type PosEventHandler = (event: PosEvent) => void | Promise<void>;

class PosEventBus {
  private handlers = new Map<PosEventType, Set<PosEventHandler>>();

  public subscribe(type: PosEventType, handler: PosEventHandler): () => void {
    if (!this.handlers.has(type)) {
      this.handlers.set(type, new Set());
    }
    this.handlers.get(type)!.add(handler);
    return () => this.unsubscribe(type, handler);
  }

  public unsubscribe(type: PosEventType, handler: PosEventHandler): void {
    const set = this.handlers.get(type);
    if (set) {
      set.delete(handler);
    }
  }

  public emit(type: PosEventType, tenantId: string, payload: Record<string, unknown>): void {
    const event: PosEvent = {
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
          console.error(`Error executing POS event handler for: ${type}`, e);
        }
      });
    }
  }
}

export const posEventBus = new PosEventBus();
export { PosEventBus };
