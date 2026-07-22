/**
 * StoreReady Analytics — Export Utilities
 *
 * Client-side CSV and JSON file generation for analytics reports.
 * Uses the browser's Blob API — no backend or server-side calls.
 */

import { RevenueMetrics, TopProduct, CategoryRevenue, OrderStatusCount } from "./types";
import { formatCurrency } from "@/lib/utils/currency";

// ── Shared download helper ────────────────────────────────────────────────
function downloadFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function toCSVRow(values: (string | number)[]): string {
  return values
    .map((v) =>
      typeof v === "string" && (v.includes(",") || v.includes('"'))
        ? `"${v.replace(/"/g, '""')}"`
        : String(v)
    )
    .join(",");
}

// ── Revenue Summary ──────────────────────────────────────────────────────
export interface ExportPayload {
  revenue: RevenueMetrics;
  topProducts: TopProduct[];
  categoryRevenue: CategoryRevenue[];
  orderStatus: OrderStatusCount[];
  rangeLabel: string;
  exportedAt: string;
}

export function exportRevenueCSV(payload: ExportPayload): void {
  const { revenue, rangeLabel, exportedAt } = payload;
  const rows: string[] = [
    toCSVRow(["StoreReady Revenue Summary"]),
    toCSVRow(["Period", rangeLabel]),
    toCSVRow(["Exported At", exportedAt]),
    "",
    toCSVRow(["Metric", "Value"]),
    toCSVRow(["Total Revenue", formatCurrency(revenue.totalRevenue)]),
    toCSVRow(["Revenue This Month", formatCurrency(revenue.revenueThisMonth)]),
    toCSVRow(["Total Orders", revenue.totalOrders]),
    toCSVRow(["Average Order Value", formatCurrency(revenue.averageOrderValue)]),
  ];
  downloadFile("storeready_revenue_summary.csv", rows.join("\n"), "text/csv");
}

export function exportProductsCSV(payload: ExportPayload): void {
  const { topProducts, rangeLabel, exportedAt } = payload;
  const header = toCSVRow(["Rank", "Product Name", "Units Sold", "Revenue", "Avg Order Value"]);
  const dataRows = topProducts.map((p, i) =>
    toCSVRow([
      i + 1,
      p.product_name,
      p.units_sold,
      formatCurrency(p.revenue),
      formatCurrency(p.avg_order_value),
    ])
  );
  const rows = [
    toCSVRow(["StoreReady Product Performance"]),
    toCSVRow(["Period", rangeLabel]),
    toCSVRow(["Exported At", exportedAt]),
    "",
    header,
    ...dataRows,
  ];
  downloadFile("storeready_product_performance.csv", rows.join("\n"), "text/csv");
}

export function exportOrderStatusCSV(payload: ExportPayload): void {
  const { orderStatus, rangeLabel, exportedAt } = payload;
  const header = toCSVRow(["Status", "Count", "Percentage"]);
  const dataRows = orderStatus.map((s) =>
    toCSVRow([s.status, s.count, `${s.percentage}%`])
  );
  const rows = [
    toCSVRow(["StoreReady Order Status Breakdown"]),
    toCSVRow(["Period", rangeLabel]),
    toCSVRow(["Exported At", exportedAt]),
    "",
    header,
    ...dataRows,
  ];
  downloadFile("storeready_order_status.csv", rows.join("\n"), "text/csv");
}

export function exportAllCSV(payload: ExportPayload): void {
  const { revenue, topProducts, orderStatus, categoryRevenue, rangeLabel, exportedAt } = payload;

  const rows: string[] = [
    toCSVRow(["StoreReady Analytics Export"]),
    toCSVRow(["Period", rangeLabel]),
    toCSVRow(["Exported At", exportedAt]),
    "",
    // Revenue
    toCSVRow(["=== REVENUE SUMMARY ==="]),
    toCSVRow(["Metric", "Value"]),
    toCSVRow(["Total Revenue", formatCurrency(revenue.totalRevenue)]),
    toCSVRow(["Revenue This Month", formatCurrency(revenue.revenueThisMonth)]),
    toCSVRow(["Total Orders", revenue.totalOrders]),
    toCSVRow(["Average Order Value", formatCurrency(revenue.averageOrderValue)]),
    "",
    // Products
    toCSVRow(["=== TOP PRODUCTS ==="]),
    toCSVRow(["Rank", "Product Name", "Units Sold", "Revenue", "Avg Order Value"]),
    ...topProducts.map((p, i) =>
      toCSVRow([i + 1, p.product_name, p.units_sold, formatCurrency(p.revenue), formatCurrency(p.avg_order_value)])
    ),
    "",
    // Order status
    toCSVRow(["=== ORDER STATUS BREAKDOWN ==="]),
    toCSVRow(["Status", "Count", "Percentage"]),
    ...orderStatus.map((s) => toCSVRow([s.status, s.count, `${s.percentage}%`])),
    "",
    // Categories
    toCSVRow(["=== CATEGORY REVENUE ==="]),
    toCSVRow(["Category", "Revenue", "Units", "Percentage"]),
    ...categoryRevenue.map((c) =>
      toCSVRow([c.category, formatCurrency(c.revenue), c.units, `${c.percentage}%`])
    ),
  ];

  downloadFile("storeready_analytics_report.csv", rows.join("\n"), "text/csv");
}

// ── JSON Export ───────────────────────────────────────────────────────────
export function exportAllJSON(payload: ExportPayload): void {
  const data = {
    meta: {
      report: "StoreReady Analytics Export",
      period: payload.rangeLabel,
      exported_at: payload.exportedAt,
    },
    revenue_summary: {
      total_revenue: payload.revenue.totalRevenue,
      revenue_this_month: payload.revenue.revenueThisMonth,
      total_orders: payload.revenue.totalOrders,
      average_order_value: payload.revenue.averageOrderValue,
    },
    top_products: payload.topProducts.map((p, i) => ({
      rank: i + 1,
      product_id: p.product_id,
      product_name: p.product_name,
      units_sold: p.units_sold,
      revenue: p.revenue,
      avg_order_value: p.avg_order_value,
    })),
    order_status_breakdown: payload.orderStatus.map((s) => ({
      status: s.status,
      count: s.count,
      percentage: s.percentage,
    })),
    category_revenue: payload.categoryRevenue.map((c) => ({
      category: c.category,
      revenue: c.revenue,
      units: c.units,
      percentage: c.percentage,
    })),
  };

  downloadFile(
    "storeready_analytics_report.json",
    JSON.stringify(data, null, 2),
    "application/json"
  );
}
