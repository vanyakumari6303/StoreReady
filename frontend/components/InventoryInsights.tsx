"use client";

import React, { useMemo } from "react";
import { Product, SalesOrder } from "@/types/api";
import { calculateInventoryMetrics } from "@/lib/analytics";
import { formatCurrency } from "@/lib/utils/currency";
import { AlertCircle, Archive, DollarSign, RefreshCw, BarChart2 } from "lucide-react";

interface Props {
  products: Product[];
  orders: SalesOrder[];
}

export default function InventoryInsights({ products, orders }: Props) {
  const metrics = useMemo(() => calculateInventoryMetrics(products, orders), [products, orders]);

  return (
    <div className="space-y-6">
      {/* 5 Inventory KPIs Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {/* KPI 1: Value */}
        <div className="p-3.5 border rounded-xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-1.5 text-zinc-400 text-xs font-bold uppercase tracking-wider mb-1">
            <DollarSign className="w-3.5 h-3.5 text-emerald-500" />
            Stock Value
          </div>
          <h4 className="text-lg font-black text-zinc-900 dark:text-white">
            {formatCurrency(metrics.totalInventoryValue)}
          </h4>
          <p className="text-[10px] text-zinc-400 font-semibold mt-1">Total valuation at retail price</p>
        </div>

        {/* KPI 2: Average stock */}
        <div className="p-3.5 border rounded-xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-1.5 text-zinc-400 text-xs font-bold uppercase tracking-wider mb-1">
            <Archive className="w-3.5 h-3.5 text-sky-500" />
            Average Stock
          </div>
          <h4 className="text-lg font-black text-zinc-900 dark:text-white">
            {metrics.averageStockQty.toFixed(0)} units
          </h4>
          <p className="text-[10px] text-zinc-400 font-semibold mt-1">Average units per SKU</p>
        </div>

        {/* KPI 3: Low stock */}
        <div className="p-3.5 border rounded-xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-1.5 text-zinc-400 text-xs font-bold uppercase tracking-wider mb-1">
            <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
            Low Stock %
          </div>
          <h4 className="text-lg font-black text-zinc-900 dark:text-white">
            {metrics.lowStockPercentage.toFixed(0)}%
          </h4>
          <p className="text-[10px] text-zinc-450 font-semibold mt-1">{metrics.lowStockCount} items low (&lt;=10)</p>
        </div>

        {/* KPI 4: Out of Stock */}
        <div className="p-3.5 border rounded-xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-1.5 text-zinc-400 text-xs font-bold uppercase tracking-wider mb-1">
            <AlertCircle className="w-3.5 h-3.5 text-red-500" />
            Out of Stock
          </div>
          <h4 className="text-lg font-black text-zinc-900 dark:text-white">
            {metrics.outOfStockCount} items
          </h4>
          <p className="text-[10px] text-zinc-400 font-semibold mt-1">SKUs with exactly 0 stock</p>
        </div>

        {/* KPI 5: Dead inventory */}
        <div className="p-3.5 border rounded-xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-1.5 text-zinc-400 text-xs font-bold uppercase tracking-wider mb-1">
            <RefreshCw className="w-3.5 h-3.5 text-zinc-500" />
            Dead Stock
          </div>
          <h4 className="text-lg font-black text-zinc-900 dark:text-white">
            {metrics.deadStockCount} items
          </h4>
          <p className="text-[10px] text-zinc-400 font-semibold mt-1">SKUs with 0 sales history</p>
        </div>
      </div>

      {/* Categories & Top valued items */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Category Value distribution list */}
        <div className="p-4 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 space-y-3">
          <div className="flex items-center gap-2">
            <BarChart2 className="w-4 h-4 text-[#8CC0EB]" />
            <h4 className="text-sm font-bold text-zinc-900 dark:text-white">Value & Stock by Category</h4>
          </div>
          <div className="space-y-3.5 max-h-56 overflow-y-auto pr-1">
            {metrics.categoryDistribution.map((c) => (
              <div key={c.category} className="space-y-1 text-xs">
                <div className="flex justify-between font-bold">
                  <span className="text-zinc-700 dark:text-zinc-300">{c.category}</span>
                  <span className="text-zinc-950 dark:text-zinc-50">
                    {formatCurrency(c.value)} ({c.stock} units)
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800">
                  <div
                    className="h-full rounded-full bg-[#8CC0EB]"
                    style={{ width: `${c.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Valued products list */}
        <div className="p-4 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 space-y-3">
          <h4 className="text-sm font-bold text-zinc-900 dark:text-white">Top 5 Highest Value SKUs</h4>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800 text-xs">
            {metrics.topValuedProducts.map((p) => (
              <div key={p.name} className="py-2.5 flex justify-between items-center first:pt-0 last:pb-0">
                <div>
                  <p className="font-extrabold text-zinc-900 dark:text-white truncate max-w-[200px]">{p.name}</p>
                  <p className="text-[10px] text-zinc-400 font-semibold mt-0.5">
                    {p.stock} units @ {formatCurrency(p.price)}/ea
                  </p>
                </div>
                <span className="font-black text-zinc-950 dark:text-zinc-50">
                  {formatCurrency(p.value)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
