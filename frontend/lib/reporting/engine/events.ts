// ─────────────────────────────────────────────────────────────
// Reporting Event Bus
// Publishes typed KPI re-calculations and snapshot caching alerts
// ─────────────────────────────────────────────────────────────

import { ReportingEventType, ReportingEvent } from "../types";

export type ReportingEventHandler = (event: ReportingEvent) => void | Promise<void>;

class ReportingEventBus {
  private handlers = new Map<ReportingEventType, Set<ReportingEventHandler>>();

  public subscribe(type: ReportingEventType, handler: ReportingEventHandler): () => void {
    if (!this.handlers.has(type)) {
      this.handlers.set(type, new Set());
    }
    this.handlers.get(type)!.add(handler);
    return () => this.unsubscribe(type, handler);
  }

  public unsubscribe(type: ReportingEventType, handler: ReportingEventHandler): void {
    const set = this.handlers.get(type);
    if (set) {
      set.delete(handler);
    }
  }

  public emit(type: ReportingEventType, tenantId: string, payload: Record<string, unknown>): void {
    const event: ReportingEvent = {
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
          console.error(`Error running reporting event handler for: ${type}`, e);
        }
      });
    }
  }
}

export const reportingEventBus = new ReportingEventBus();
export { ReportingEventBus };
