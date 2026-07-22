// ─────────────────────────────────────────────────────────────
// Admin Engine Event Bus
// Publishes typed user-creation and API key revocation events
// ─────────────────────────────────────────────────────────────

import { AdminEventType, AdminEvent } from "../types";

export type AdminEventHandler = (event: AdminEvent) => void | Promise<void>;

class AdminEventBus {
  private handlers = new Map<AdminEventType, Set<AdminEventHandler>>();

  public subscribe(type: AdminEventType, handler: AdminEventHandler): () => void {
    if (!this.handlers.has(type)) {
      this.handlers.set(type, new Set());
    }
    this.handlers.get(type)!.add(handler);
    return () => this.unsubscribe(type, handler);
  }

  public unsubscribe(type: AdminEventType, handler: AdminEventHandler): void {
    const set = this.handlers.get(type);
    if (set) {
      set.delete(handler);
    }
  }

  public emit(type: AdminEventType, tenantId: string, payload: Record<string, unknown>): void {
    const event: AdminEvent = {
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
          console.error(`Error executing admin event handler for: ${type}`, e);
        }
      });
    }
  }
}

export const adminEventBus = new AdminEventBus();
export { AdminEventBus };
