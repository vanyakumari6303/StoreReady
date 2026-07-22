/**
 * StoreReady Analytics — Product & Category Calculations
 *
 * Aggregates order line items to derive product-level and
 * category-level revenue/volume metrics client-side.
 */

import { SalesOrder, Product } from "@/types/api";
import { TopProduct, CategoryRevenue, COMPLETED_STATUSES } from "./types";

/** Returns orders whose status qualifies as completed for product analytics */
function completedOnly(orders: SalesOrder[]): SalesOrder[] {
  return orders.filter((o) => COMPLETED_STATUSES.has(o.status));
}

/**
 * Aggregate completed order line items by product_id.
 * Returns top N products sorted by revenue descending.
 *
 * Formula:
 *   units_sold = Σ item.quantity for product
 *   revenue    = Σ item.quantity × item.unit_price for product
 *   avg_order_value = revenue / order count for that product
 */
export function calculateTopProducts(
  orders: SalesOrder[],
  products: Product[],
  limit = 10
): TopProduct[] {
  const productMap = new Map(products.map((p) => [p.id, p.name]));

  const stats = new Map<
    string,
    { units: number; revenue: number; orderIds: Set<string> }
  >();

  for (const order of completedOnly(orders)) {
    for (const item of order.items ?? []) {
      const existing = stats.get(item.product_id) ?? {
        units: 0,
        revenue: 0,
        orderIds: new Set<string>(),
      };
      existing.units += item.quantity;
      existing.revenue += item.quantity * Number(item.unit_price);
      existing.orderIds.add(order.id);
      stats.set(item.product_id, existing);
    }
  }

  return Array.from(stats.entries())
    .map(([pid, s]) => ({
      product_id: pid,
      product_name: productMap.get(pid) ?? `Product ${pid.slice(0, 6)}`,
      units_sold: s.units,
      revenue: s.revenue,
      avg_order_value: s.orderIds.size > 0 ? s.revenue / s.orderIds.size : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, limit);
}

/**
 * Aggregate completed order line items by product category.
 * Uses the product catalog to map product_id → category.
 * Returns categories sorted by revenue descending with percentage.
 *
 * Formula:
 *   category_revenue = Σ item.quantity × item.unit_price for all products in that category
 */
export function calculateCategoryRevenue(
  orders: SalesOrder[],
  products: Product[]
): CategoryRevenue[] {
  const productCategoryMap = new Map(
    products.map((p) => [p.id, p.category ?? "Uncategorized"])
  );

  const stats = new Map<string, { revenue: number; units: number }>();

  for (const order of completedOnly(orders)) {
    for (const item of order.items ?? []) {
      const cat = productCategoryMap.get(item.product_id) ?? "Uncategorized";
      const existing = stats.get(cat) ?? { revenue: 0, units: 0 };
      existing.revenue += item.quantity * Number(item.unit_price);
      existing.units += item.quantity;
      stats.set(cat, existing);
    }
  }

  const total = Array.from(stats.values()).reduce((s, v) => s + v.revenue, 0);

  return Array.from(stats.entries())
    .map(([category, v]) => ({
      category,
      revenue: v.revenue,
      units: v.units,
      percentage: total > 0 ? Math.round((v.revenue / total) * 100) : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);
}
