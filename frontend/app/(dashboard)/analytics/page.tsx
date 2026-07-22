"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  fetchAnalyticsData,
  AnalyticsTimeRange,
  calculateRevenueMetrics,
  COMPLETED_STATUSES,
  ORDER_STATUS_COLORS,
  TIME_RANGE_OPTIONS,
  buildRevenueTrend,
  RevenueMetrics,
  TopProduct,
  CategoryRevenue,
  OrderStatusCount,
  CustomerMetrics,
  AnalyticsData,
} from "@/lib/analytics";
import type { SalesOrder } from "@/types/api";
import { formatCurrency } from "@/lib/utils/currency";
import LoadingSpinner from "@/components/LoadingSpinner";
import {
  AlertTriangle,
  RefreshCw,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  LayoutGrid,
  Info,
  Maximize2,
  Minimize2,
} from "lucide-react";

import dynamic from "next/dynamic";

// Dynamically import heavy chart widgets
const ExecutiveSummary = dynamic(() => import("@/components/ExecutiveSummary"), { ssr: false, loading: () => <LoadingSpinner /> });
const RevenueTrendChart = dynamic(() => import("@/components/RevenueTrendChart"), { ssr: false, loading: () => <LoadingSpinner /> });
const MonthlyRevenueChart = dynamic(() => import("@/components/MonthlyRevenueChart"), { ssr: false, loading: () => <LoadingSpinner /> });
const SalesHeatmap = dynamic(() => import("@/components/SalesHeatmap"), { ssr: false, loading: () => <LoadingSpinner /> });
const HourlySalesChart = dynamic(() => import("@/components/HourlySalesChart"), { ssr: false, loading: () => <LoadingSpinner /> });
const TopProductsTable = dynamic(() => import("@/components/TopProductsTable"), { ssr: false, loading: () => <LoadingSpinner /> });
const InventoryInsights = dynamic(() => import("@/components/InventoryInsights"), { ssr: false, loading: () => <LoadingSpinner /> });
const CustomerAnalytics = dynamic(() => import("@/components/CustomerAnalytics"), { ssr: false, loading: () => <LoadingSpinner /> });
const ProductPerformance = dynamic(() => import("@/components/ProductPerformance"), { ssr: false, loading: () => <LoadingSpinner /> });
const ForecastChart = dynamic(() => import("@/components/ForecastChart"), { ssr: false, loading: () => <LoadingSpinner /> });
const DashboardSnapshot = dynamic(() => import("@/components/DashboardSnapshot"), { ssr: false, loading: () => <LoadingSpinner /> });

// Modals & Filters
const AnalyticsFilters = dynamic(() => import("@/components/AnalyticsFilters"), { ssr: false, loading: () => <LoadingSpinner /> });
const ExportReportModal = dynamic(() => import("@/components/ExportReportModal"), { ssr: false, loading: () => <LoadingSpinner /> });
const AnalyticsInfoModal = dynamic(() => import("@/components/AnalyticsInfoModal"), { ssr: false, loading: () => <LoadingSpinner /> });
interface ExportReportPayload {
  revenue: RevenueMetrics;
  topProducts: TopProduct[];
  categoryRevenue: CategoryRevenue[];
  orderStatus: OrderStatusCount[];
  customerMetrics: CustomerMetrics | AnalyticsData | null;
  inventoryMetrics: CustomerMetrics | AnalyticsData | null;
  rangeLabel: string;
}

interface WidgetItem {
  id: string;
  name: string;
  visible: boolean;
}

const DEFAULT_WIDGETS: WidgetItem[] = [
  { id: "executive", name: "Executive Summary & Insights", visible: true },
  { id: "trend", name: "Sales & Revenue Trend Chart", visible: true },
  { id: "monthly", name: "Monthly Sales Bar Columns", visible: true },
  { id: "heatmap", name: "Daily Sales Heatmap Grid", visible: true },
  { id: "hourly", name: "Hourly Activity Waves", visible: true },
  { id: "products", name: "Top Revenue Products", visible: true },
  { id: "inventory", name: "Inventory Valuation Metrics", visible: true },
  { id: "customers", name: "Customer Segments & CLV", visible: true },
  { id: "forecast", name: "Least-Squares Sales Forecasting", visible: true },
];

export default function AnalyticsPage() {
  const [timeRange, setTimeRange] = useState<AnalyticsTimeRange>("30d");
  const [simulationEnabled, setSimulationEnabled] = useState(false);
  const [compactMode, setCompactMode] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isInfoOpen, setIsInfoOpen] = useState(false);

  // Widget settings layout manager
  const [widgets, setWidgets] = useState<WidgetItem[]>([]);
  const [isConfiguringLayout, setIsConfiguringLayout] = useState(false);

  // Load layout from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("analytics_layout_v2");
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as WidgetItem[];
        // Align in case of missing items
        const merged = DEFAULT_WIDGETS.map((def) => {
          const matched = parsed.find((p) => p.id === def.id);
          return matched ? { ...def, visible: matched.visible } : def;
        });
        // Sort based on saved keys
        const sorted = [...merged].sort((a, b) => {
          const idxA = parsed.findIndex((p) => p.id === a.id);
          const idxB = parsed.findIndex((p) => p.id === b.id);
          return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
        });
        setWidgets(sorted);
      } catch (e) {
        setWidgets(DEFAULT_WIDGETS);
      }
    } else {
      setWidgets(DEFAULT_WIDGETS);
    }
  }, []);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["analytics", "full-raw"],
    queryFn: fetchAnalyticsData,
    staleTime: 30000,
  });

  const toggleWidgetVisibility = (id: string) => {
    const updated = widgets.map((w) => (w.id === id ? { ...w, visible: !w.visible } : w));
    setWidgets(updated);
    localStorage.setItem("analytics_layout_v2", JSON.stringify(updated));
  };

  const moveWidget = (id: string, direction: "up" | "down") => {
    const idx = widgets.findIndex((w) => w.id === id);
    if (idx === -1) return;
    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= widgets.length) return;

    const updated = [...widgets];
    const [moved] = updated.splice(idx, 1);
    updated.splice(targetIdx, 0, moved);

    setWidgets(updated);
    localStorage.setItem("analytics_layout_v2", JSON.stringify(updated));
  };

  // 10k Orders Simulator Engine
  const simulatedData = useMemo(() => {
    if (!data) return null;
    if (!simulationEnabled) return data;

    const baseOrders = data.orders;
    const targetCount = 10000;
    const result: SalesOrder[] = [];

    // Stagger dates in the last 60 days
    const now = new Date().getTime();
    const sixtyDays = 60 * 24 * 60 * 60 * 1000;

    // Seed mock orders if database has exactly 0 orders
    const seedList = (baseOrders.length > 0 ? baseOrders : [
      {
        id: "seed-1",
        tenant_id: "default",
        customer_id: "c-1",
        status: "completed",
        subtotal_amount: 1500,
        tax_amount: 270,
        discount_amount: 100,
        total_amount: 1670,
        order_number: "SR-0001",
        created_at: new Date(now - 10 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date(now - 10 * 24 * 60 * 60 * 1000).toISOString(),
        items: [{ product_id: "p-1", quantity: 2, unit_price: 750 }],
      },
      {
        id: "seed-2",
        tenant_id: "default",
        customer_id: "c-2",
        status: "delivered",
        subtotal_amount: 3200,
        tax_amount: 576,
        discount_amount: 200,
        total_amount: 3576,
        order_number: "SR-0002",
        created_at: new Date(now - 5 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date(now - 5 * 24 * 60 * 60 * 1000).toISOString(),
        items: [{ product_id: "p-2", quantity: 1, unit_price: 3200 }],
      },
    ]) as SalesOrder[];

    const pseudoRandom = (seed: number) => {
      const x = Math.sin(seed) * 10000;
      return x - Math.floor(x);
    };

    for (let i = 0; i < targetCount; i++) {
      const base = seedList[i % seedList.length];
      const rand1 = pseudoRandom(i);
      const rand2 = pseudoRandom(i + 17);
      const offset = rand1 * sixtyDays;
      const dateStr = new Date(now - offset).toISOString();
      const simTotal = Number(base.total_amount) * (0.85 + rand2 * 0.3);

      result.push({
        ...base,
        id: `sim-${i}-${base.id.slice(0, 4)}`,
        tenant_id: base.tenant_id || "default",
        created_at: dateStr,
        updated_at: dateStr,
        total_amount: Math.round(simTotal),
        subtotal_amount: Math.round(simTotal * 0.82),
        tax_amount: Math.round(simTotal * 0.18),
      });
    }

    return {
      ...data,
      orders: result,
    };
  }, [data, simulationEnabled]);

  // Aggregated calculations based on time filter
  const processedMetrics = useMemo(() => {
    if (!simulatedData) return null;
    const { orders, products, customers } = simulatedData;
    const now = new Date();

    // Filter orders by date range
    const cutoff = (() => {
      if (timeRange === "7d") return new Date(now.getTime() - (7 * 24 * 60 * 60 * 1000));
      if (timeRange === "30d") return new Date(now.getTime() - (30 * 24 * 60 * 60 * 1000));
      if (timeRange === "90d") return new Date(now.getTime() - (90 * 24 * 60 * 60 * 1000));
      if (timeRange === "thisMonth") return new Date(now.getFullYear(), now.getMonth(), 1);
      return null; // All time
    })();

    const filteredOrders = cutoff
      ? orders.filter((o) => new Date(o.created_at) >= cutoff)
      : orders;

    // KPI Summary calculations
    const completedFiltered = filteredOrders.filter((o) =>
      COMPLETED_STATUSES.has(o.status.toLowerCase())
    );
    const totalRev = completedFiltered.reduce((s, o) => s + Number(o.total_amount || 0), 0);
    const totalOrders = completedFiltered.length;
    const averageOrderValue = totalOrders > 0 ? totalRev / totalOrders : 0;

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const revenueThisMonth = orders
      .filter((o) => COMPLETED_STATUSES.has(o.status.toLowerCase()) && new Date(o.created_at) >= startOfMonth)
      .reduce((s, o) => s + Number(o.total_amount || 0), 0);

    // Product Ranking
    const productMap = new Map(products.map((p) => [p.id, p.name]));
    const salesStats = new Map<string, { units: number; revenue: number }>();
    completedFiltered.forEach((o) => {
      o.items?.forEach((item) => {
        const existing = salesStats.get(item.product_id) ?? { units: 0, revenue: 0 };
        existing.units += item.quantity;
        existing.revenue += item.quantity * Number(item.unit_price || 0);
        salesStats.set(item.product_id, existing);
      });
    });

    const topProductsList = Array.from(salesStats.entries())
      .map(([pid, s]) => ({
        product_id: pid,
        product_name: productMap.get(pid) ?? `Product ${pid.slice(0, 6)}`,
        units_sold: s.units,
        revenue: s.revenue,
        avg_order_value: s.units > 0 ? s.revenue / s.units : 0,
      }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);

    // Order status counts
    const statusCounts: Record<string, number> = {};
    filteredOrders.forEach((o) => {
      statusCounts[o.status] = (statusCounts[o.status] ?? 0) + 1;
    });
    const orderStatusList = Object.entries(statusCounts).map(([status, count]) => {
      const percentage = filteredOrders.length > 0 ? Math.round((count / filteredOrders.length) * 100) : 0;
      return {
        status,
        count,
        percentage,
        color: ORDER_STATUS_COLORS[status] || "#A0AEC0",
      };
    });

    return {
      revenueKPIs: {
        totalRevenue: totalRev,
        revenueThisMonth,
        totalOrders,
        averageOrderValue,
      },
      topProducts: topProductsList,
      orderStatus: orderStatusList,
    };
  }, [simulatedData, timeRange]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <LoadingSpinner />
        <p className="text-sm font-semibold text-zinc-400">Synchronizing Store Analytics...</p>
      </div>
    );
  }

  if (error || !data || !simulatedData || !processedMetrics) {
    return (
      <div className="p-8 border rounded-2xl max-w-xl mx-auto text-center space-y-4" style={{ borderColor: "var(--sr-error)" }}>
        <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto" />
        <h4 className="text-base font-extrabold text-zinc-900 dark:text-white">API Sync Failure</h4>
        <p className="text-xs text-zinc-450 leading-relaxed">
          Verify your FastAPI local backend database is running and authenticated.
        </p>
        <button
          onClick={() => refetch()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#8CC0EB] text-zinc-950 hover:opacity-90"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Retry Fetch
        </button>
      </div>
    );
  }

  const { orders: activeOrders, products: activeProducts, customers: activeCustomers } = simulatedData;

  const rangeLabel =
    TIME_RANGE_OPTIONS.find((t) => t.value === timeRange)?.label || "Selected Period";

  const exportPayload: ExportReportPayload = {
    revenue: processedMetrics.revenueKPIs,
    topProducts: processedMetrics.topProducts,
    categoryRevenue: [], // calculated inside export modal
    orderStatus: processedMetrics.orderStatus,
    customerMetrics: simulatedData, // raw stats passed downstream
    inventoryMetrics: simulatedData,
    rangeLabel,
  };

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
            Analytics & Reports
          </h2>
          <p className="text-xs font-semibold text-zinc-400">
            Advanced client-side business intelligence aggregates, snapshots, and forecasts.
          </p>
        </div>

        {/* Layout config toggle & compact mode */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCompactMode(!compactMode)}
            className="p-2 rounded-xl border text-zinc-550 hover:bg-zinc-50 dark:hover:bg-zinc-850"
            style={{ borderColor: "var(--sr-border)" }}
            title={compactMode ? "Expand Spacing" : "Compact Layout"}
          >
            {compactMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setIsConfiguringLayout(!isConfiguringLayout)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-850"
            style={{
              borderColor: "var(--sr-border)",
              backgroundColor: isConfiguringLayout ? "var(--sr-primary)" : "transparent",
              color: isConfiguringLayout ? "#2D3748" : undefined,
            }}
          >
            <LayoutGrid className="w-4 h-4" />
            Customize Layout
          </button>
        </div>
      </div>

      {/* Control bar */}
      <AnalyticsFilters
        timeRange={timeRange}
        setTimeRange={setTimeRange}
        simulationEnabled={simulationEnabled}
        setSimulationEnabled={setSimulationEnabled}
        onOpenExport={() => setIsExportOpen(true)}
        onOpenInfo={() => setIsInfoOpen(true)}
        onRefresh={() => refetch()}
        hasOrders={activeOrders.length > 0}
        isSimulating={simulationEnabled && activeOrders.length < 10000}
      />

      {/* Snapshot overview banner */}
      <DashboardSnapshot
        timeFilterLabel={rangeLabel}
        revenue={processedMetrics.revenueKPIs.totalRevenue}
        ordersCount={processedMetrics.revenueKPIs.totalOrders}
        customersCount={activeCustomers.length}
        productsCount={activeProducts.length}
        simulationActive={simulationEnabled}
      />

      {/* Customize Layout Toolbar */}
      {isConfiguringLayout && (
        <div className="p-4 border rounded-2xl bg-zinc-50/50 dark:bg-zinc-950/20 border-zinc-200 dark:border-zinc-800 space-y-3">
          <h4 className="text-xs font-bold text-zinc-900 dark:text-white uppercase tracking-wider">
            Reorder & Toggle Visibility of Widgets
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            {widgets.map((w, idx) => (
              <div
                key={w.id}
                className="p-2.5 rounded-xl border flex items-center justify-between bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-xs"
              >
                <span className="font-bold truncate max-w-[150px]">{w.name}</span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => toggleWidgetVisibility(w.id)}
                    className="p-1.5 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    title={w.visible ? "Hide Widget" : "Show Widget"}
                  >
                    {w.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-zinc-400" />}
                  </button>
                  <button
                    disabled={idx === 0}
                    onClick={() => moveWidget(w.id, "up")}
                    className="p-1.5 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    disabled={idx === widgets.length - 1}
                    onClick={() => moveWidget(w.id, "down")}
                    className="p-1.5 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Widgets stream layout */}
      <div className={`space-y-6 ${compactMode ? "gap-y-4 space-y-4" : ""}`}>
        {widgets
          .filter((w) => w.visible)
          .map((w) => {
            let widgetContent = null;
            const title = w.name;
            let description = "";

            if (w.id === "executive") {
              widgetContent = (
                <ExecutiveSummary
                  products={activeProducts}
                  customers={activeCustomers}
                  orders={activeOrders}
                />
              );
              description = "Daily comparisons, automated quick insights, and Business Health status score.";
            } else if (w.id === "trend") {
              widgetContent = (
                <RevenueTrendChart
                  data={buildRevenueTrend(activeOrders, timeRange)}
                  height={compactMode ? 220 : 280}
                />
              );
              description = "Sales transactions volume and revenue trends representation.";
            } else if (w.id === "monthly") {
              widgetContent = <MonthlyRevenueChart orders={activeOrders} />;
              description = "Calendar-month transaction growth metrics.";
            } else if (w.id === "heatmap") {
              widgetContent = <SalesHeatmap orders={activeOrders} />;
              description = "Visual grid mapping activity densities across days.";
            } else if (w.id === "hourly") {
              widgetContent = <HourlySalesChart orders={activeOrders} />;
              description = "Hourly slots indicating peak customer purchasing times.";
            } else if (w.id === "products") {
              widgetContent = (
                <ProductPerformance products={activeProducts} orders={activeOrders} />
              );
              description = "Category revenue share treemaps, leaderboards, and slow-moving items.";
            } else if (w.id === "inventory") {
              widgetContent = (
                <InventoryInsights products={activeProducts} orders={activeOrders} />
              );
              description = "Active stock valuations, category breakdowns, and low/dead stock lists.";
            } else if (w.id === "customers") {
              widgetContent = (
                <CustomerAnalytics customers={activeCustomers} orders={activeOrders} />
              );
              description = "Lifetime valuations, user segments, and repeat purchaser ratios.";
            } else if (w.id === "forecast") {
              widgetContent = (
                <ForecastChart products={activeProducts} orders={activeOrders} />
              );
              description = "Linear least-squares mathematical model forecasting sales slopes.";
            }

            if (!widgetContent) return null;

            return (
              <div
                key={w.id}
                className="p-6 rounded-2xl border bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-xs space-y-4"
              >
                <div>
                  <h3 className="text-base font-extrabold text-zinc-900 dark:text-white">
                    {title}
                  </h3>
                  <p className="text-[10px] font-semibold text-zinc-400 mt-0.5">
                    {description}
                  </p>
                </div>
                <div className="pt-2">{widgetContent}</div>
              </div>
            );
          })}
      </div>

      {/* Custom mod dialogues */}
      <ExportReportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        payload={exportPayload}
      />

      <AnalyticsInfoModal isOpen={isInfoOpen} onClose={() => setIsInfoOpen(false)} />
    </div>
  );
}
