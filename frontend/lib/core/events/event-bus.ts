// ─────────────────────────────────────────────────────────────
// StoreReady Core — Domain Event Bus
// Lightweight typed pub-sub for decoupled module communication
// ─────────────────────────────────────────────────────────────

import { DomainEvent, DomainEventType } from "./event-types";
import { generateId } from "../../admin/engine/helpers";

type EventHandler<T = unknown> = (event: DomainEvent<T>) => void | Promise<void>;

export interface IEventBus {
  publish<T>(type: DomainEventType, module: string, tenantId: string, userId: string, correlationId: string, payload: T): void;
  subscribe<T>(type: DomainEventType, handler: EventHandler<T>): () => void;
  subscribeAll(handler: EventHandler): () => void;
}

export class EventBus implements IEventBus {
  private handlers = new Map<DomainEventType, EventHandler[]>();
  private globalHandlers: EventHandler[] = [];

  public publish<T>(
    type: DomainEventType,
    module: string,
    tenantId: string,
    userId: string,
    correlationId: string,
    payload: T
  ): void {
    const event: DomainEvent<T> = {
      id: generateId("evt"),
      type,
      module,
      tenantId,
      userId,
      timestamp: new Date().toISOString(),
      correlationId,
      version: 1,
      payload,
    };

    // Dispatch to specific type handlers
    const handlers = this.handlers.get(type) || [];
    for (const handler of handlers) {
      try { handler(event); } catch (e) { console.error(`EventBus handler error for ${type}:`, e); }
    }

    // Dispatch to global catch-all handlers
    for (const handler of this.globalHandlers) {
      try { handler(event); } catch (e) { console.error("EventBus global handler error:", e); }
    }
  }

  public subscribe<T>(type: DomainEventType, handler: EventHandler<T>): () => void {
    if (!this.handlers.has(type)) {
      this.handlers.set(type, []);
    }
    this.handlers.get(type)!.push(handler as EventHandler);

    return () => {
      const list = this.handlers.get(type) || [];
      this.handlers.set(type, list.filter((h) => h !== handler));
    };
  }

  public subscribeAll(handler: EventHandler): () => void {
    this.globalHandlers.push(handler);
    return () => {
      this.globalHandlers = this.globalHandlers.filter((h) => h !== handler);
    };
  }
}

export const defaultEventBus = new EventBus();
