// ─────────────────────────────────────────────────────────────
// CRM Event Bus
// Publishes typed loyalty profiles and wallets activities
// ─────────────────────────────────────────────────────────────

import { CrmEventType } from "../types";

export interface CrmEvent {
  type: CrmEventType;
  timestamp: string;
  tenantId: string;
  payload: Record<string, unknown>;
}

export type CrmEventHandler = (event: CrmEvent) => void | Promise<void>;

class CrmEventBus {
  private handlers = new Map<CrmEventType, Set<CrmEventHandler>>();

  public subscribe(type: CrmEventType, handler: CrmEventHandler): () => void {
    if (!this.handlers.has(type)) {
      this.handlers.set(type, new Set());
    }
    this.handlers.get(type)!.add(handler);
    return () => this.unsubscribe(type, handler);
  }

  public unsubscribe(type: CrmEventType, handler: CrmEventHandler): void {
    const set = this.handlers.get(type);
    if (set) {
      set.delete(handler);
    }
  }

  public emit(type: CrmEventType, tenantId: string, payload: Record<string, unknown>): void {
    const event: CrmEvent = {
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
          console.error(`Error executing CRM event handler for: ${type}`, e);
        }
      });
    }
  }
}

export const crmEventBus = new CrmEventBus();
export { CrmEventBus };
