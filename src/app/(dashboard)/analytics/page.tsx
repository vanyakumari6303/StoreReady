"use client";

import React from "react";
import {
  IndianRupee,
  ShoppingCart,
  Percent,
  ShoppingBag,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils/currency";
import KPICard from "@/components/KPICard";
import LoadingSpinner from "@/components/LoadingSpinner";
import {
  useRevenueSummary,
  useInventoryValuation,
  useLowStock,
  useTopSelling,
} from "@/hooks/useAnalyticsQueries";

export default function AnalyticsPage() {
  const {
    data: revenueSummary,
    isLoading: isLoadingRevenue,
    error: errorRevenue,
    refetch: refetchRevenue,
  } = useRevenueSummary();

  const {
    data: inventoryValuation,
    isLoading: isLoadingInventory,
    error: errorInventory,
    refetch: refetchInventory,
  } = useInventoryValuation();

  const {
    data: lowStock,
    isLoading: isLoadingLowStock,
    error: errorLowStock,
    refetch: refetchLowStock,
  } = useLowStock();

  const {
    data: topSelling,
    isLoading: isLoadingTopSelling,
    error: errorTopSelling,
    refetch: refetchTopSelling,
  } = useTopSelling();

  const isLoading =
    isLoadingRevenue || isLoadingInventory || isLoadingLowStock || isLoadingTopSelling;
  const isError =
    errorRevenue || errorInventory || errorLowStock || errorTopSelling;

  const handleRetryAll = () => {
    refetchRevenue();
    refetchInventory();
    refetchLowStock();
    refetchTopSelling();
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <LoadingSpinner size="lg" />
        <p className="text-sm font-semibold" style={{ color: "var(--sr-text-secondary)" }}>
          Loading store analytics from live backend...
        </p>
      </div>
    );
  }

  if (isError || !revenueSummary || !inventoryValuation || !lowStock || !topSelling) {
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
            Analytics Processing Failure
          </h3>
          <p className="text-sm leading-relaxed" style={{ color: "var(--sr-text-secondary)" }}>
            One or more analytics queries failed to retrieve database summaries.
          </p>
          <p className="text-xs" style={{ color: "var(--sr-text-muted)" }}>
            Please check connection credentials or try reloading the datasets.
          </p>
        </div>
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={handleRetryAll}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold shadow transition-all duration-200"
            style={{
              backgroundColor: "var(--sr-primary)",
              color: "#2D3748",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.opacity = "0.9";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.opacity = "1";
            }}
          >
            <RefreshCw className="w-4 h-4 animate-spin-hover" /> Retry All
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight" style={{ color: "var(--sr-text-primary)" }}>
            Analytics Overview
          </h2>
          <p className="font-medium text-sm" style={{ color: "var(--sr-text-secondary)" }}>
            Detailed breakdown of sales revenues, inventory valuations, and stock performance.
          </p>
        </div>
        <button 
          onClick={handleRetryAll}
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
          <RefreshCw className="w-4 h-4" /> Refresh Data
        </button>
      </div>

      {/* Financial & Valuation Metrics */}
      <div className="space-y-4">
        <h3 className="text-base font-extrabold tracking-tight" style={{ color: "var(--sr-text-muted)" }}>
          BUSINESS INTEL & VALUATIONS
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <KPICard
            title="Total Revenue"
            value={formatCurrency(revenueSummary.total_revenue)}
            icon={IndianRupee}
            variant="success"
            subtext="Total processed order sales"
          />
          <KPICard
            title="Total Sales Orders"
            value={revenueSummary.total_orders}
            icon={ShoppingCart}
            variant="default"
            subtext="Complete order count"
          />
          <KPICard
            title="Average Order Value"
            value={formatCurrency(revenueSummary.average_order_value)}
            icon={Percent}
            variant="info"
            subtext="Average customer receipt total"
          />
          <KPICard
            title="Total Inventory Value"
            value={formatCurrency(inventoryValuation.inventory_value)}
            icon={IndianRupee}
            variant="success"
            subtext="Calculated current stock assets value"
          />
          <KPICard
            title="Total Stock Units"
            value={inventoryValuation.total_stock_units}
            icon={ShoppingBag}
            variant="default"
            subtext="Count of units currently stored"
          />
          <KPICard
            title="Catalog Products"
            value={inventoryValuation.total_products}
            icon={ShoppingBag}
            variant="default"
            subtext="Distinct items configured"
          />
        </div>
      </div>

      {/* Operational Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Low Stock Table */}
        <div 
          className="p-6 rounded-2xl border shadow-sm space-y-4"
          style={{
            backgroundColor: "var(--sr-surface)",
            borderColor: "var(--sr-border)",
          }}
        >
          <div>
            <h3 className="text-lg font-bold" style={{ color: "var(--sr-text-primary)" }}>
              Low Stock Products
            </h3>
            <p className="text-sm font-medium" style={{ color: "var(--sr-text-secondary)" }}>
              Items with current stock levels under threshold (10 units)
            </p>
          </div>

          <div className="overflow-y-auto max-h-[320px] pr-1.5 scrollbar-thin">
            {lowStock && lowStock.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b" style={{ borderColor: "var(--sr-border-subtle)" }}>
                      <th className="py-2.5 font-bold" style={{ color: "var(--sr-text-muted)" }}>Product Name</th>
                      <th className="py-2.5 font-bold text-right" style={{ color: "var(--sr-text-muted)" }}>Stock Remaining</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lowStock.map((prod) => (
                      <tr key={prod.product_id} className="border-b last:border-b-0" style={{ borderColor: "var(--sr-border-subtle)" }}>
                        <td className="py-3 font-semibold" style={{ color: "var(--sr-text-primary)" }}>
                          {prod.product_name}
                        </td>
                        <td className="py-3 font-extrabold text-right text-rose-600 dark:text-rose-450">
                          {prod.stock_quantity}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-12 text-sm" style={{ color: "var(--sr-text-muted)" }}>
                No low-stock items detected. Stock levels are healthy!
              </div>
            )}
          </div>
        </div>

        {/* Top Selling Products Progress List */}
        <div 
          className="p-6 rounded-2xl border shadow-sm space-y-4"
          style={{
            backgroundColor: "var(--sr-surface)",
            borderColor: "var(--sr-border)",
          }}
        >
          <div>
            <h3 className="text-lg font-bold" style={{ color: "var(--sr-text-primary)" }}>
              Top Selling Products
            </h3>
            <p className="text-sm font-medium" style={{ color: "var(--sr-text-secondary)" }}>
              Merchant items sorted by unit sales quantity
            </p>
          </div>

          <div className="space-y-4 overflow-y-auto max-h-[320px] pr-1.5 scrollbar-thin">
            {topSelling && topSelling.length > 0 ? (
              topSelling.map((prod, idx) => {
                const maxSold = topSelling[0]?.units_sold || 1;
                const percentage = Math.round((prod.units_sold / maxSold) * 100);
                return (
                  <div key={prod.product_id} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold" style={{ color: "var(--sr-text-primary)" }}>
                        {idx + 1}. {prod.product_name}
                      </span>
                      <span className="font-extrabold" style={{ color: "var(--sr-text-primary)" }}>
                        {prod.units_sold} sold
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full" style={{ backgroundColor: "var(--sr-background)" }}>
                      <div 
                        className="h-full rounded-full transition-all duration-500" 
                        style={{ 
                          width: `${percentage}%`,
                          backgroundColor: "var(--sr-primary)"
                        }} 
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-12 text-sm" style={{ color: "var(--sr-text-muted)" }}>
                No sales transaction volume recorded yet.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
