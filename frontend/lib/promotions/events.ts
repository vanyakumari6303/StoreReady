export type PromotionEventType =
  | "PROMOTION_APPLIED"
  | "PROMOTION_SKIPPED"
  | "PROMOTION_EXPIRED"
  | "PROMOTION_CREATED"
  | "PROMOTION_UPDATED"
  | "PROMOTION_ARCHIVED"
  | "PROMOTION_IMPORTED"
  | "PROMOTION_EXPORTED"
  | "SIMULATION_COMPLETED"
  | "ANALYTICS_GENERATED";

export interface PromotionEvent {
  type: PromotionEventType;
  timestamp: string;
  tenantId: string;
  payload: unknown;
}

export type PromotionEventHandler = (event: PromotionEvent) => void | Promise<void>;

class PromotionEventBus {
  private handlers = new Map<PromotionEventType, Set<PromotionEventHandler>>();

  public subscribe(type: PromotionEventType, handler: PromotionEventHandler): () => void {
    if (!this.handlers.has(type)) {
      this.handlers.set(type, new Set());
    }
    this.handlers.get(type)!.add(handler);
    return () => this.unsubscribe(type, handler);
  }

  public unsubscribe(type: PromotionEventType, handler: PromotionEventHandler): void {
    const set = this.handlers.get(type);
    if (set) {
      set.delete(handler);
    }
  }

  public emit(type: PromotionEventType, tenantId: string, payload: unknown): void {
    const event: PromotionEvent = {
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
          console.error(`Error executing subscriber for event: ${type}`, e);
        }
      });
    }
  }
}

export const promotionEventBus = new PromotionEventBus();
export { PromotionEventBus };
