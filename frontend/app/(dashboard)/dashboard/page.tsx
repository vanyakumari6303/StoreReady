"use client";

import React from "react";
import {
  ShoppingBag,
  Truck,
  AlertTriangle,
  RefreshCw,
  IndianRupee,
  Calendar,
  TrendingUp,
  Bell,
  Users,
  Plus,
  Rocket,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import KPICard from "@/components/KPICard";
import LoadingSpinner from "@/components/LoadingSpinner";
import { useDashboard } from "@/hooks/useAnalyticsQueries";
import { formatCurrency } from "@/lib/utils/currency";
import { getCategoryImage } from "@/lib/store-templates/category-images";
import { getProductImage } from "@/lib/catalog/product-images";

export default function DashboardPage() {
  const { data, isLoading, error, refetch } = useDashboard();
  const [recentImports, setRecentImports] = React.useState<{ name: string; category: string; price: number }[]>([]);

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("recent_imports");
      if (stored) {
        try {
          setRecentImports(JSON.parse(stored));
        } catch (e) {
          console.error("Failed to parse recent imports:", e);
        }
      }
    }
  }, []);

  const handleDismissRecentImports = () => {
    localStorage.removeItem("recent_imports");
    setRecentImports([]);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <LoadingSpinner size="lg" />
        <p className="text-sm font-semibold" style={{ color: "var(--sr-text-secondary)" }}>
          Loading executive metrics from live backend...
        </p>
      </div>
    );
  }

  if (error || !data) {
    const errorMsg = error
      ? (error as { response?: { data?: { detail?: string } }; message?: string }).response?.data?.detail ||
        (error as Error).message
      : "No dashboard analytics returned.";

    return (
      <div 
        className="p-8 rounded-2xl border max-w-2xl mx-auto space-y-6 text-center shadow-sm"
        style={{
          backgroundColor: "var(--sr-surface)",
          borderColor: "var(--sr-error)",
        }}
      >
        <div 
          className="w-16 h-16 rounded-full flex items-center justify-center mx-auto shadow-sm"
          style={{
            backgroundColor: "var(--sr-error-soft)",
            color: "var(--sr-error)",
          }}
        >
          <AlertTriangle className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h3 className="text-lg font-bold" style={{ color: "var(--sr-text-primary)" }}>
            API Connection Failure
          </h3>
          <p className="text-sm leading-relaxed" style={{ color: "var(--sr-text-secondary)" }}>
            {errorMsg}
          </p>
          <p className="text-xs" style={{ color: "var(--sr-text-muted)" }}>
            Verify your FastAPI backend is running and correct connection credentials are set.
          </p>
        </div>
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => refetch()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold shadow transition-all duration-200"
            style={{
              backgroundColor: "var(--sr-primary)",
              color: "#FFFFFF",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.opacity = "0.9";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.opacity = "1";
            }}
          >
            <RefreshCw className="w-4 h-4 animate-spin-hover" /> Retry Connection
          </button>
        </div>
      </div>
    );
  }

  const { kpis, recent_activity } = data;

  // Compile full 8 KPI metrics using existing components
  const kpiData = [
    {
      title: "Total Revenue",
      value: formatCurrency(kpis.total_revenue),
      icon: IndianRupee,
      variant: "success" as const,
      subtext: "Lifetime accumulated sales",
    },
    {
      title: "Monthly Revenue",
      value: formatCurrency(kpis.monthly_revenue),
      icon: Calendar,
      variant: "info" as const,
      subtext: "Current month sales",
    },
    {
      title: "Today's Revenue",
      value: formatCurrency(kpis.today_revenue),
      icon: TrendingUp,
      variant: "success" as const,
      subtext: "Completed sales today",
    },
    {
      title: "Open Alerts",
      value: kpis.open_alert_count,
      icon: Bell,
      variant: kpis.critical_alert_count > 0 ? ("error" as const) : ("warning" as const),
      subtext: `${kpis.critical_alert_count} critical issues pending`,
    },
    {
      title: "Total Customers",
      value: kpis.total_customers,
      icon: Users,
      variant: "default" as const,
      subtext: "Registered shoppers",
    },
    {
      title: "Total Products",
      value: kpis.total_products,
      icon: ShoppingBag,
      variant: "default" as const,
      subtext: "Items in catalog",
    },
    {
      title: "Total Suppliers",
      value: kpis.total_suppliers,
      icon: Truck,
      variant: "default" as const,
      subtext: "Active vendor partners",
    },
    {
      title: "Low Stock Count",
      value: kpis.low_stock_count,
      icon: AlertTriangle,
      variant: kpis.low_stock_count > 0 ? ("error" as const) : ("default" as const),
      subtext: "Stock units under limit (10)",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Launch Store Wizard Alert Card */}
      {kpis.total_products === 0 && (
        <div 
          className="p-6 rounded-3xl border border-[#A7F0DD] flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm transition-all duration-300 bg-[#EBFBF6]"
        >
          <div className="flex items-start gap-4">
            <div className="p-3.5 rounded-2xl bg-[#345C32] text-white shadow-sm flex-shrink-0">
              <Rocket className="w-6 h-6 text-[#A7F0DD]" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-extrabold text-[#1E1E1E]">
                Launch Your Store
              </h3>
              <p className="text-sm font-semibold text-[#345C32] leading-relaxed">
                Import a ready-made catalog and start selling immediately.
              </p>
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <Link
              href="/setup-store"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm shadow-sm transition-all duration-200 bg-[#345C32] hover:bg-[#284926] text-white"
            >
              <Sparkles className="w-4 h-4 text-[#A7F0DD]" />
              Launch Wizard
            </Link>
            <Link
              href="/inventory"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm shadow-sm transition-all duration-200 bg-white hover:bg-[#F7F9F7] text-[#345C32] border border-[#345C32]/30"
            >
              Add Product Manually
            </Link>
          </div>
        </div>
      )}


      {/* Recently Imported Products Section (Phase 6) */}
      {recentImports && recentImports.length > 0 && (
        <div className="p-6 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-500 animate-pulse" />
              <h3 className="text-lg font-black text-zinc-900 dark:text-white">
                Recently Imported Products
              </h3>
            </div>
            <button
              onClick={handleDismissRecentImports}
              className="text-xs font-bold px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-850 hover:bg-zinc-50 dark:hover:bg-zinc-850 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
            >
              Dismiss
            </button>
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-4">
            {recentImports.map((prod, idx) => (
              <div 
                key={idx} 
                className="p-3.5 rounded-2xl border border-zinc-150 dark:border-zinc-850 bg-zinc-50/20 dark:bg-zinc-950/20 flex flex-col justify-between space-y-2.5"
              >
                <div className="h-16 w-full rounded-xl overflow-hidden bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center border border-zinc-150 dark:border-zinc-800">
                  <img 
                    src={(prod as { image_url?: string }).image_url || getProductImage(prod.name, prod.category)} 
                    alt={prod.name} 
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="space-y-0.5 text-left">
                  <h4 className="text-[11px] font-black text-zinc-900 dark:text-white line-clamp-1" title={prod.name}>
                    {prod.name}
                  </h4>
                  <p className="text-[9px] font-bold text-indigo-650 dark:text-indigo-400 uppercase tracking-wide">
                    {prod.category}
                  </p>
                  <p className="text-[10px] font-extrabold text-zinc-700 dark:text-zinc-300 font-mono">
                    {formatCurrency(prod.price)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Page Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight" style={{ color: "var(--sr-text-primary)" }}>
            Welcome back, Merchant
          </h2>
          <p className="font-medium text-sm" style={{ color: "var(--sr-text-secondary)" }}>
            Here&apos;s a live overview of your multi-tenant eCommerce store metrics.
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <Link
            href="/orders"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all duration-200"
            style={{
              backgroundColor: "var(--sr-surface)",
              borderColor: "var(--sr-border)",
              color: "var(--sr-text-primary)",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.backgroundColor = "var(--sr-background)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.backgroundColor = "var(--sr-surface)";
            }}
          >
            Manage Orders
          </Link>
          <Link
            href="/inventory"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold shadow-md transition-all duration-200"
            style={{
              backgroundColor: "var(--sr-primary)",
              color: "#FFFFFF",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.opacity = "0.9";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.opacity = "1";
            }}
          >
            <Plus className="w-4 h-4" /> Add Product
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 animate-fade-in">
        {kpiData.map((kpi, idx) => (
          <KPICard
            key={idx}
            title={kpi.title}
            value={kpi.value}
            icon={kpi.icon}
            subtext={kpi.subtext}
            variant={kpi.variant}
          />
        ))}
      </div>

      {/* Secondary Contents Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Operational Metrics Block */}
        <div 
          className="lg:col-span-2 p-6 rounded-2xl border shadow-sm space-y-6"
          style={{
            backgroundColor: "var(--sr-surface)",
            borderColor: "var(--sr-border)",
          }}
        >
          <div>
            <h3 className="text-lg font-bold" style={{ color: "var(--sr-text-primary)" }}>
              Fulfillment & Operations
            </h3>
            <p className="text-sm font-medium" style={{ color: "var(--sr-text-secondary)" }}>
              Real-time processing status and delivery tracking overview
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {[
              { label: "Processing Orders", value: kpis.processing_orders, highlight: false },
              { label: "Shipped Orders", value: kpis.shipped_orders, highlight: false },
              { label: "Delivered Orders", value: kpis.delivered_orders, highlight: false },
              { label: "Active Shipments", value: kpis.total_active_shipments, highlight: false },
              { label: "Pending Shipments", value: kpis.pending_shipments, highlight: false },
              {
                label: "Delivery Success",
                value: `${kpis.delivery_success_rate.toFixed(1)}%`,
                highlight: true,
              },
            ].map((metric) => (
              <div 
                key={metric.label}
                className="p-4 rounded-xl border"
                style={{
                  backgroundColor: "var(--sr-background)",
                  borderColor: "var(--sr-border-subtle)",
                }}
              >
                <span className="block text-xs font-bold uppercase tracking-wider mb-1" style={{ color: "var(--sr-text-muted)" }}>
                  {metric.label}
                </span>
                <span 
                  className="text-xl font-extrabold"
                  style={{
                    color: metric.highlight ? "var(--sr-success)" : "var(--sr-text-primary)",
                  }}
                >
                  {metric.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activity Timeline Feed */}
        <div 
          className="p-6 rounded-2xl border shadow-sm flex flex-col space-y-4"
          style={{
            backgroundColor: "var(--sr-surface)",
            borderColor: "var(--sr-border)",
          }}
        >
          <div>
            <h3 className="text-lg font-bold" style={{ color: "var(--sr-text-primary)" }}>
              Recent Activity
            </h3>
            <p className="text-sm font-medium" style={{ color: "var(--sr-text-secondary)" }}>
              Chronological ledger of tenant events
            </p>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3.5 max-h-[220px] pr-1.5 scrollbar-thin">
            {recent_activity && recent_activity.length > 0 ? (
              recent_activity.map((activity) => (
                <div key={activity.id} className="flex items-start gap-3 text-xs leading-normal">
                  <div 
                    className="w-2.5 h-2.5 rounded-full mt-1 flex-shrink-0"
                    style={{ backgroundColor: "var(--sr-primary)" }}
                  />
                  <div className="space-y-0.5 min-w-0">
                    <p className="font-bold truncate" style={{ color: "var(--sr-text-primary)" }}>
                      {activity.action.replace(/_/g, " ").toUpperCase()} - {activity.entity_type}
                    </p>
                    <p className="font-semibold" style={{ color: "var(--sr-text-muted)" }}>
                      {new Date(activity.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-sm" style={{ color: "var(--sr-text-muted)" }}>
                No recent activity records found.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
