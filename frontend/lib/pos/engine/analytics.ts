// ─────────────────────────────────────────────────────────────
// POS Analytics Plugins
// Computes read-only dashboard sales analytics
// ─────────────────────────────────────────────────────────────

import { ReceiptData } from "../types";

export interface IPosAnalyticsPlugin {
  name: string;
  process(receipts: ReceiptData[], result: Record<string, unknown>): void;
}

export class BasketAnalyticsPlugin implements IPosAnalyticsPlugin {
  public name = "BasketAnalytics";

  public process(receipts: ReceiptData[], result: Record<string, unknown>): void {
    const totalTransactions = receipts.length;
    if (totalTransactions === 0) {
      result.averageBasketSize = 0;
      return;
    }
    const totalItems = receipts.reduce((sum, r) => sum + r.items.reduce((s, i) => s + i.quantity, 0), 0);
    result.averageBasketSize = Math.round((totalItems / totalTransactions) * 10) / 10;
  }
}

export class PaymentMixPlugin implements IPosAnalyticsPlugin {
  public name = "PaymentMix";

  public process(receipts: ReceiptData[], result: Record<string, unknown>): void {
    const mix: Record<string, number> = { cash: 0, card: 0, upi: 0, wallet: 0 };
    receipts.forEach((r) => {
      r.payments.forEach((p) => {
        const method = p.method.toLowerCase();
        mix[method] = (mix[method] || 0) + p.amount;
      });
    });
    result.paymentMix = mix;
  }
}

class AnalyticsPluginRegistry {
  private plugins: IPosAnalyticsPlugin[] = [];

  constructor() {
    this.register(new BasketAnalyticsPlugin());
    this.register(new PaymentMixPlugin());
  }

  public register(plugin: IPosAnalyticsPlugin): void {
    this.plugins.push(plugin);
  }

  public runAll(receipts: ReceiptData[]): Record<string, unknown> {
    const result: Record<string, unknown> = {
      totalSales: receipts.reduce((sum, r) => sum + r.total, 0),
      transactionCount: receipts.length,
    };
    this.plugins.forEach((p) => {
      try {
        p.process(receipts, result);
      } catch (e) {
        console.error(`Analytics plugin ${p.name} failed:`, e);
      }
    });
    return result;
  }
}

export const analyticsPluginRegistry = new AnalyticsPluginRegistry();
