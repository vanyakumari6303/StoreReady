/**
 * StoreReady Analytics Calculations
 *
 * Implements client-side in-memory data reduction functions for dashboard metrics.
 */

import { Product, Customer, SalesOrder } from "@/types/api";
import { getDayOfWeekLabel, getHourlyLabel, AnalyticsTimeRange } from "./date-utils";
import { formatCurrency } from "@/lib/utils/currency";

// ─── Cost Multipliers for Profit calculations ──────────────────────────────
export const COST_MULTIPLIERS: Record<string, number> = {
  grocery: 0.80,
  electronics: 0.88,
  fashion: 0.55,
  pharmacy: 0.75,
  furniture: 0.60,
  restaurant: 0.45,
};

export function getProductCostMultiplier(category: string | null | undefined): number {
  if (!category) return 0.70;
  const normalized = category.toLowerCase().trim();
  return COST_MULTIPLIERS[normalized] ?? 0.70;
}

export const COMPLETED_STATUSES = new Set(["completed", "delivered"]);

// ─── Sales & Revenue Metrics ────────────────────────────────────────────────
export interface RevenueKPIs {
  totalRevenue: number;
  revenueThisMonth: number;
  totalOrders: number;
  averageOrderValue: number;
}

export function calculateRevenueMetrics(
  filteredOrders: SalesOrder[],
  allOrders: SalesOrder[]
): RevenueKPIs {
  const completedFiltered = filteredOrders.filter((o) =>
    COMPLETED_STATUSES.has(o.status.toLowerCase())
  );
  const totalRevenue = completedFiltered.reduce((s, o) => s + Number(o.total_amount || 0), 0);
  const totalOrders = completedFiltered.length;
  const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const revenueThisMonth = allOrders
    .filter((o) => COMPLETED_STATUSES.has(o.status.toLowerCase()) && new Date(o.created_at) >= startOfMonth)
    .reduce((s, o) => s + Number(o.total_amount || 0), 0);

  return { totalRevenue, revenueThisMonth, totalOrders, averageOrderValue };
}

// ─── Inventory Analytics ────────────────────────────────────────────────────
export interface InventoryKPIs {
  totalInventoryValue: number;
  lowStockCount: number;
  lowStockPercentage: number;
  outOfStockCount: number;
  averageStockQty: number;
  deadStockCount: number;
  categoryDistribution: { category: string; stock: number; value: number; percentage: number }[];
  topValuedProducts: { name: string; value: number; stock: number; price: number }[];
}

export function calculateInventoryMetrics(
  products: Product[],
  orders: SalesOrder[]
): InventoryKPIs {
  const totalInventoryValue = products.reduce(
    (s, p) => s + (p.stock_quantity * Number(p.price || 0)),
    0
  );

  const lowStockThreshold = 10;
  const outOfStockCount = products.filter((p) => p.stock_quantity === 0).length;
  const lowStockCount = products.filter(
    (p) => p.stock_quantity > 0 && p.stock_quantity <= lowStockThreshold
  ).length;
  const lowStockPercentage = products.length > 0 ? (lowStockCount / products.length) * 100 : 0;

  const averageStockQty =
    products.length > 0
      ? products.reduce((s, p) => s + p.stock_quantity, 0) / products.length
      : 0;

  // Dead stock: Products with 0 sales in the system
  const soldProductIds = new Set<string>();
  orders.forEach((o) => {
    if (COMPLETED_STATUSES.has(o.status.toLowerCase())) {
      o.items?.forEach((item) => soldProductIds.add(item.product_id));
    }
  });
  const deadStockCount = products.filter((p) => !soldProductIds.has(p.id) && p.stock_quantity > 0).length;

  // Category Stock & Value Distribution
  const catStats = new Map<string, { stock: number; value: number }>();
  products.forEach((p) => {
    const cat = p.category || "Uncategorized";
    const val = p.stock_quantity * Number(p.price || 0);
    const existing = catStats.get(cat) ?? { stock: 0, value: 0 };
    existing.stock += p.stock_quantity;
    existing.value += val;
    catStats.set(cat, existing);
  });

  const totalStock = products.reduce((s, p) => s + p.stock_quantity, 0);
  const categoryDistribution = Array.from(catStats.entries()).map(([cat, stats]) => ({
    category: cat,
    stock: stats.stock,
    value: stats.value,
    percentage: totalStock > 0 ? Math.round((stats.stock / totalStock) * 100) : 0,
  })).sort((a, b) => b.value - a.value);

  // Top Inventory Value Products
  const topValuedProducts = [...products]
    .map((p) => ({
      name: p.name,
      value: p.stock_quantity * Number(p.price || 0),
      stock: p.stock_quantity,
      price: Number(p.price || 0),
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);

  return {
    totalInventoryValue,
    lowStockCount,
    lowStockPercentage,
    outOfStockCount,
    averageStockQty,
    deadStockCount,
    categoryDistribution,
    topValuedProducts,
  };
}

// ─── Customer Analytics ─────────────────────────────────────────────────────
export interface CustomerKPIs {
  totalCustomers: number;
  activeCustomers: number;
  repeatCustomers: number;
  repeatPurchaseRate: number;
  avgOrdersPerCustomer: number;
  customerGrowth: { label: string; count: number }[];
  customerSegments: { segment: string; count: number; percentage: number; color: string }[];
  topCustomersList: { name: string; email: string; orderCount: number; totalSpend: number }[];
}

export function calculateCustomerMetrics(
  orders: SalesOrder[],
  customers: Customer[]
): CustomerKPIs {
  const totalCustomers = customers.length;
  const activeCustomers = customers.filter((c) => c.is_active).length;

  const orderCountMap = new Map<string, { count: number; spend: number }>();
  orders.forEach((o) => {
    const existing = orderCountMap.get(o.customer_id) ?? { count: 0, spend: 0 };
    existing.count += 1;
    if (COMPLETED_STATUSES.has(o.status.toLowerCase())) {
      existing.spend += Number(o.total_amount || 0);
    }
    orderCountMap.set(o.customer_id, existing);
  });

  const repeatCustomers = Array.from(orderCountMap.values()).filter((c) => c.count > 1).length;
  const repeatPurchaseRate = totalCustomers > 0 ? (repeatCustomers / totalCustomers) * 100 : 0;
  const avgOrdersPerCustomer = totalCustomers > 0 ? orders.length / totalCustomers : 0;

  // Customer Segments (e.g. VIP, Active, Sleepy, New)
  let vipCount = 0;
  let activeCount = 0;
  let sleepyCount = 0;
  let newCount = 0;

  customers.forEach((c) => {
    const stats = orderCountMap.get(c.id);
    if (!stats || stats.count === 0) {
      sleepyCount += 1;
    } else if (stats.spend >= 15000) {
      vipCount += 1;
    } else if (stats.count >= 3) {
      activeCount += 1;
    } else {
      newCount += 1;
    }
  });

  const customerSegments = [
    { segment: "VIP Customers (Spend >= ₹15k)", count: vipCount, color: "#8CC0EB" },
    { segment: "Active Core (3+ Orders)", count: activeCount, color: "#9AB17A" },
    { segment: "New Buyers (< 3 Orders)", count: newCount, color: "#ECC94B" },
    { segment: "Dormant (0 Orders)", count: sleepyCount, color: "#FC8181" },
  ].map((seg) => ({
    ...seg,
    percentage: totalCustomers > 0 ? Math.round((seg.count / totalCustomers) * 100) : 0,
  }));

  // Top Customers List
  const customerMetaMap = new Map(customers.map((c) => [c.id, { name: c.name, email: c.email ?? "" }]));
  const topCustomersList = Array.from(orderCountMap.entries())
    .map(([cid, stat]) => {
      const meta = customerMetaMap.get(cid) ?? { name: `Customer ${cid.slice(0, 6)}`, email: "" };
      return {
        name: meta.name,
        email: meta.email,
        orderCount: stat.count,
        totalSpend: stat.spend,
      };
    })
    .sort((a, b) => b.totalSpend - a.totalSpend)
    .slice(0, 5);

  // Customer Growth over time
  const monthlyBuckets = new Map<string, number>();
  customers.forEach((c) => {
    const date = new Date(c.created_at);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    monthlyBuckets.set(key, (monthlyBuckets.get(key) ?? 0) + 1);
  });

  let cumulativeCount = 0;
  const customerGrowth = Array.from(monthlyBuckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, count]) => {
      cumulativeCount += count;
      const [year, month] = key.split("-");
      const label = new Date(Number(year), Number(month) - 1, 1).toLocaleDateString("en-IN", {
        month: "short",
        year: "numeric",
      });
      return { label, count: cumulativeCount };
    });

  return {
    totalCustomers,
    activeCustomers,
    repeatCustomers,
    repeatPurchaseRate,
    avgOrdersPerCustomer,
    customerGrowth,
    customerSegments,
    topCustomersList,
  };
}

// ─── Product Analytics ──────────────────────────────────────────────────────
export interface ProductPerformance {
  topRevenueProducts: { name: string; revenue: number; sold: number }[];
  mostSoldProducts: { name: string; sold: number; revenue: number }[];
  slowMovingProducts: { name: string; sold: number; stock: number }[];
  highestMarginProducts: { name: string; marginPercent: number; profit: number; revenue: number }[];
  bestCategory: string;
  worstCategory: string;
  treemapData: { name: string; size: number; value: number; color: string }[];
}

export function calculateProductMetrics(
  orders: SalesOrder[],
  products: Product[]
): ProductPerformance {
  const productMap = new Map(products.map((p) => [p.id, p]));
  const salesStats = new Map<string, { sold: number; revenue: number; cost: number }>();

  // Only completed/delivered orders
  const completedOrders = orders.filter((o) =>
    COMPLETED_STATUSES.has(o.status.toLowerCase())
  );

  for (const order of completedOrders) {
    for (const item of order.items || []) {
      const pObj = productMap.get(item.product_id);
      const category = pObj?.category || "Default";
      const costFactor = getProductCostMultiplier(category);
      const revenue = item.quantity * Number(item.unit_price || 0);
      const cost = revenue * costFactor;

      const existing = salesStats.get(item.product_id) ?? { sold: 0, revenue: 0, cost: 0 };
      existing.sold += item.quantity;
      existing.revenue += revenue;
      existing.cost += cost;
      salesStats.set(item.product_id, existing);
    }
  }

  const salesStatsArray = Array.from(salesStats.entries()).map(([pid, s]) => {
    const pObj = productMap.get(pid);
    const name = pObj?.name ?? `Product ${pid.slice(0, 6)}`;
    const profit = s.revenue - s.cost;
    const marginPercent = s.revenue > 0 ? (profit / s.revenue) * 100 : 0;
    return {
      id: pid,
      name,
      sold: s.sold,
      revenue: s.revenue,
      cost: s.cost,
      profit,
      marginPercent,
    };
  });

  const topRevenueProducts = [...salesStatsArray]
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5)
    .map((p) => ({ name: p.name, revenue: p.revenue, sold: p.sold }));

  const mostSoldProducts = [...salesStatsArray]
    .sort((a, b) => b.sold - a.sold)
    .slice(0, 5)
    .map((p) => ({ name: p.name, sold: p.sold, revenue: p.revenue }));

  const highestMarginProducts = [...salesStatsArray]
    .sort((a, b) => b.marginPercent - a.marginPercent)
    .slice(0, 5)
    .map((p) => ({ name: p.name, marginPercent: p.marginPercent, profit: p.profit, revenue: p.revenue }));

  // Slow moving products (stock > 0 and low sales)
  const slowMovingProducts = products
    .filter((p) => p.stock_quantity > 0)
    .map((p) => {
      const stats = salesStats.get(p.id);
      return { name: p.name, sold: stats?.sold ?? 0, stock: p.stock_quantity };
    })
    .sort((a, b) => a.sold - b.sold)
    .slice(0, 5);

  // Best/Worst category
  const catRevenue = new Map<string, number>();
  products.forEach((p) => {
    const cat = p.category || "Uncategorized";
    catRevenue.set(cat, 0);
  });
  salesStatsArray.forEach((p) => {
    const pObj = productMap.get(p.id);
    const cat = pObj?.category || "Uncategorized";
    catRevenue.set(cat, (catRevenue.get(cat) ?? 0) + p.revenue);
  });

  const sortedCatRevenue = Array.from(catRevenue.entries()).sort((a, b) => b[1] - a[1]);
  const bestCategory = sortedCatRevenue[0]?.[0] || "None";
  const worstCategory = sortedCatRevenue[sortedCatRevenue.length - 1]?.[0] || "None";

  // Treemap structure matching category revenue splits
  const colors = ["#8CC0EB", "#9AB17A", "#ECC94B", "#FC8181", "#BFDDF0", "#FEB2B2"];
  const treemapData = sortedCatRevenue.slice(0, 6).map(([cat, rev], idx) => ({
    name: cat,
    size: rev,
    value: rev,
    color: colors[idx % colors.length],
  }));

  return {
    topRevenueProducts,
    mostSoldProducts,
    slowMovingProducts,
    highestMarginProducts,
    bestCategory,
    worstCategory,
    treemapData,
  };
}

// ─── Profit Analytics ───────────────────────────────────────────────────────
export interface ProfitKPIs {
  grossSales: number;
  taxAmount: number;
  discountAmount: number;
  netSales: number;
  avgDiscountRate: number;
  refundPercentage: number;
  cancellationPercentage: number;
  grossProfit: number;
}

export function calculateProfitMetrics(orders: SalesOrder[]): ProfitKPIs {
  const completedOrders = orders.filter((o) =>
    COMPLETED_STATUSES.has(o.status.toLowerCase())
  );

  const grossSales = completedOrders.reduce(
    (s, o) => s + Number(o.subtotal_amount || o.total_amount || 0),
    0
  );
  const taxAmount = completedOrders.reduce((s, o) => s + Number(o.tax_amount || 0), 0);
  const discountAmount = completedOrders.reduce((s, o) => s + Number(o.discount_amount || 0), 0);
  const netSales = completedOrders.reduce((s, o) => s + Number(o.total_amount || 0), 0);

  const avgDiscountRate =
    grossSales > 0 ? (discountAmount / grossSales) * 100 : 0;

  // Status ratios
  const totalCount = orders.length;
  const refundCount = orders.filter((o) => o.status.toLowerCase() === "refunded").length;
  const cancelCount = orders.filter((o) => o.status.toLowerCase() === "cancelled").length;

  const refundPercentage = totalCount > 0 ? (refundCount / totalCount) * 100 : 0;
  const cancellationPercentage = totalCount > 0 ? (cancelCount / totalCount) * 100 : 0;

  return {
    grossSales,
    taxAmount,
    discountAmount,
    netSales,
    avgDiscountRate,
    refundPercentage,
    cancellationPercentage,
    grossProfit: grossSales - discountAmount,
  };
}

// ─── Business Health Score Calculator ────────────────────────────────────────
export function calculateBusinessHealth(
  orders: SalesOrder[],
  customers: Customer[],
  products: Product[]
): number {
  if (orders.length === 0) return 70; // baseline

  // 1. Revenue Growth estimation (weight: 30%)
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - (30 * 24 * 60 * 60 * 1000));
  const sixtyDaysAgo = new Date(now.getTime() - (60 * 24 * 60 * 60 * 1000));

  const completed = orders.filter((o) => COMPLETED_STATUSES.has(o.status.toLowerCase()));
  const currentSales = completed
    .filter((o) => new Date(o.created_at) >= thirtyDaysAgo)
    .reduce((s, o) => s + Number(o.total_amount), 0);
  const previousSales = completed
    .filter((o) => {
      const d = new Date(o.created_at);
      return d >= sixtyDaysAgo && d < thirtyDaysAgo;
    })
    .reduce((s, o) => s + Number(o.total_amount), 0);

  let growthScore = 75;
  if (previousSales > 0) {
    const pct = ((currentSales - previousSales) / previousSales) * 100;
    growthScore = Math.min(Math.max(75 + pct * 0.5, 30), 100);
  }

  // 2. Repeat Customer Rate (weight: 20%)
  const orderCountMap = new Map<string, number>();
  orders.forEach((o) => orderCountMap.set(o.customer_id, (orderCountMap.get(o.customer_id) ?? 0) + 1));
  const repeatBuyers = Array.from(orderCountMap.values()).filter((c) => c > 1).length;
  const repeatRate = customers.length > 0 ? (repeatBuyers / customers.length) * 100 : 0;
  const repeatScore = Math.min(Math.max(repeatRate * 2, 40), 100);

  // 3. Inventory Turnover proxy (weight: 20%)
  const totalStock = products.reduce((s, p) => s + p.stock_quantity, 0);
  const totalSold = completed.reduce((s, o) => s + (o.items?.reduce((is, item) => is + item.quantity, 0) ?? 0), 0);
  const turnoverRatio = totalStock > 0 ? totalSold / totalStock : 0.5;
  const turnoverScore = Math.min(Math.max(turnoverRatio * 100, 50), 100);

  // 4. Order Completion Rate (weight: 20%)
  const cancelledCount = orders.filter((o) => o.status.toLowerCase() === "cancelled").length;
  const refundedCount = orders.filter((o) => o.status.toLowerCase() === "refunded").length;
  const failRate = orders.length > 0 ? ((cancelledCount + refundedCount) / orders.length) * 100 : 0;
  const completionScore = 100 - failRate;

  // 5. Cancellation rate penalty (weight: 10%)
  const cancelRate = orders.length > 0 ? (cancelledCount / orders.length) * 100 : 0;
  const cancelScore = Math.max(100 - cancelRate * 3, 20);

  const weightedScore = Math.round(
    (growthScore * 0.3) +
    (repeatScore * 0.2) +
    (turnoverScore * 0.2) +
    (completionScore * 0.2) +
    (cancelScore * 0.1)
  );

  return Math.min(Math.max(weightedScore, 10), 100);
}

// ─── Client Heuristic Quick Insights ───────────────────────────────────────
export function generateQuickInsights(
  orders: SalesOrder[],
  products: Product[],
  kpis: RevenueKPIs
): string[] {
  const insights: string[] = [];
  if (orders.length === 0) return ["Start adding sales orders to unlock insights."];

  // Insight 1: Monthly sales grow estimation
  const completed = orders.filter((o) => COMPLETED_STATUSES.has(o.status.toLowerCase()));
  const totalRev = kpis.totalRevenue;
  if (totalRev > 0) {
    insights.push(`Your store has generated ${formatCurrency(totalRev)} in net sales.`);
  }

  // Insight 2: Category share insight
  const catRev = new Map<string, number>();
  const productMap = new Map(products.map((p) => [p.id, p]));
  completed.forEach((o) => {
    o.items?.forEach((item) => {
      const p = productMap.get(item.product_id);
      const cat = p?.category || "Uncategorized";
      catRev.set(cat, (catRev.get(cat) ?? 0) + (item.quantity * Number(item.unit_price || 0)));
    });
  });

  const sortedCat = Array.from(catRev.entries()).sort((a, b) => b[1] - a[1]);
  if (sortedCat[0] && totalRev > 0) {
    const share = Math.round((sortedCat[0][1] / totalRev) * 100);
    insights.push(`${sortedCat[0][0]} is your leading category contributing ${share}% of revenue.`);
  }

  // Insight 3: Repeat loyalty
  const orderCountMap = new Map<string, number>();
  orders.forEach((o) => orderCountMap.set(o.customer_id, (orderCountMap.get(o.customer_id) ?? 0) + 1));
  const repeatCount = Array.from(orderCountMap.values()).filter((c) => c > 1).length;
  if (repeatCount > 0 && orders.length > 0) {
    const repeatRate = Math.round((repeatCount / Math.max(orderCountMap.size, 1)) * 100);
    insights.push(`Repeat buyers represent ${repeatRate}% of active store accounts.`);
  }

  // Insight 4: Slow categories
  const lowStock = products.filter((p) => p.stock_quantity > 0 && p.stock_quantity <= 5);
  if (lowStock.length > 0) {
    insights.push(`Warning: ${lowStock.length} items are running low on stock and need restocking.`);
  } else {
    insights.push("Inventory stock levels are healthy across categories.");
  }

  // Insight 5: Highest ticket basket
  const aov = kpis.averageOrderValue;
  if (aov > 0) {
    insights.push(`Average shopper spend per transaction (AOV) is currently ${formatCurrency(aov)}.`);
  }

  return insights;
}
