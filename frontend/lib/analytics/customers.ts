/**
 * StoreReady Analytics — Customer Calculations
 *
 * Derives customer-level insights from order and customer datasets.
 */

import { SalesOrder, Customer } from "@/types/api";
import { CustomerMetrics } from "./types";

/**
 * Build customer metrics from the full customer and order datasets.
 *
 * Formulas:
 *   totalCustomers       = customers.length
 *   activeCustomers      = count(customers where is_active = true)
 *   repeatCustomers      = count(customers with > 1 associated order)
 *   avgOrdersPerCustomer = totalOrders / totalCustomers (or 0)
 *   newCustomersThisMonth = count(customers created in current calendar month)
 */
export function calculateCustomerMetrics(
  orders: SalesOrder[],
  customers: Customer[]
): CustomerMetrics {
  const totalCustomers = customers.length;
  const activeCustomers = customers.filter((c) => c.is_active).length;

  // Count orders per customer_id
  const orderCountById = new Map<string, number>();
  for (const order of orders) {
    orderCountById.set(
      order.customer_id,
      (orderCountById.get(order.customer_id) ?? 0) + 1
    );
  }

  const repeatCustomers = Array.from(orderCountById.values()).filter(
    (count) => count > 1
  ).length;

  const avgOrdersPerCustomer =
    totalCustomers > 0 ? orders.length / totalCustomers : 0;

  // New customers this month
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const newCustomersThisMonth = customers.filter(
    (c) => new Date(c.created_at) >= monthStart
  ).length;

  return {
    totalCustomers,
    activeCustomers,
    repeatCustomers,
    avgOrdersPerCustomer,
    newCustomersThisMonth,
  };
}

/**
 * Get the count distribution of order statuses from the filtered order set.
 * Returns a Record<status, count>.
 */
export function getOrderStatusCounts(orders: SalesOrder[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const o of orders) {
    counts[o.status] = (counts[o.status] ?? 0) + 1;
  }
  return counts;
}
