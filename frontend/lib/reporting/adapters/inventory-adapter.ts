// ─────────────────────────────────────────────────────────────
// Reporting → Inventory Adapter
// Retrieves stock valuation and low stock counts
// ─────────────────────────────────────────────────────────────

import { Product } from "@/types/api";

export interface InventoryReportMetrics {
  totalValue: number;
  lowStockCount: number;
}

export class InventoryReportAdapter {
  /**
   * Aggregates products list into inventory metrics.
   */
  public summarizeInventory(products: Product[]): InventoryReportMetrics {
    const totalValue = products.reduce((sum, p) => sum + (p.price * (p.stock_quantity || 0)), 0);
    const lowStockCount = products.filter((p) => (p.stock_quantity || 0) <= 5).length;

    return {
      totalValue,
      lowStockCount,
    };
  }
}
export const inventoryReportAdapter = new InventoryReportAdapter();
