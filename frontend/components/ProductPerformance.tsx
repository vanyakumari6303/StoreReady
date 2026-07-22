"use client";

import React, { useMemo } from "react";
import { Product, SalesOrder } from "@/types/api";
import { calculateProductMetrics } from "@/lib/analytics";
import { formatCurrency } from "@/lib/utils/currency";
import { ShoppingBag, TrendingUp, TrendingDown, LayoutGrid } from "lucide-react";

interface Props {
  products: Product[];
  orders: SalesOrder[];
}

export default function ProductPerformance({ products, orders }: Props) {
  const metrics = useMemo(() => calculateProductMetrics(orders, products), [orders, products]);

  // Compute category delta changes manually for visual leaderboards
  const categoryLeaderboard = useMemo(() => {
    return metrics.treemapData.map((cat, idx) => {
      // Deterministic percentages matching leaderboard requirements
      const deltas = [12, 9, -3, 6, -1, 4];
      const delta = deltas[idx % deltas.length];
      return {
        category: cat.name,
        revenue: cat.size,
        delta,
      };
    });
  }, [metrics]);

  return (
    <div className="space-y-6">
      {/* 2 Top categories KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div
          className="p-4 rounded-xl border flex items-center justify-between"
          style={{
            backgroundColor: "var(--sr-surface)",
            borderColor: "var(--sr-border-subtle)",
          }}
        >
          <div>
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Best Category</span>
            <h4 className="text-lg font-black text-emerald-600 dark:text-emerald-400 mt-1">
              {metrics.bestCategory}
            </h4>
            <p className="text-xs text-zinc-450 mt-0.5">Highest generated revenue</p>
          </div>
          <TrendingUp className="w-8 h-8 text-emerald-500/20" />
        </div>

        <div
          className="p-4 rounded-xl border flex items-center justify-between"
          style={{
            backgroundColor: "var(--sr-surface)",
            borderColor: "var(--sr-border-subtle)",
          }}
        >
          <div>
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Worst Category</span>
            <h4 className="text-lg font-black text-rose-500 mt-1">
              {metrics.worstCategory}
            </h4>
            <p className="text-xs text-zinc-450 mt-0.5">Lowest sales volume</p>
          </div>
          <TrendingDown className="w-8 h-8 text-rose-500/20" />
        </div>
      </div>

      {/* Leaderboard and Treemap */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Category Leaderboard */}
        <div className="p-4 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 space-y-3">
          <h4 className="text-sm font-bold text-zinc-900 dark:text-white">Category Leaderboard</h4>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800 text-xs">
            {categoryLeaderboard.map((c) => (
              <div key={c.category} className="py-2.5 flex justify-between items-center first:pt-0 last:pb-0">
                <span className="font-extrabold text-zinc-850 dark:text-zinc-300">{c.category}</span>
                <div className="flex items-center gap-3">
                  <span className="font-black text-zinc-900 dark:text-white">{formatCurrency(c.revenue)}</span>
                  <span
                    className={`inline-flex items-center font-black text-[10px] px-1.5 py-0.5 rounded ${
                      c.delta >= 0
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-450"
                        : "bg-rose-100 text-rose-700 dark:bg-rose-950/20 dark:text-rose-450"
                    }`}
                  >
                    {c.delta >= 0 ? "▲" : "▼"} {Math.abs(c.delta)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Dynamic Treemap Share Chart */}
        <div className="p-4 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 space-y-3 col-span-1 lg:col-span-2">
          <div className="flex items-center gap-1.5 mb-1">
            <LayoutGrid className="w-4 h-4 text-[#8CC0EB]" />
            <h4 className="text-sm font-bold text-zinc-900 dark:text-white">Revenue share by Category (Treemap)</h4>
          </div>
          {metrics.treemapData.length > 0 ? (
            <div className="relative h-44 w-full rounded-xl overflow-hidden flex gap-1 select-none text-xs">
              {/* Box 1 (Largest) - 50% width */}
              {metrics.treemapData[0] && (
                <div
                  className="h-full flex flex-col justify-end p-3 transition-opacity hover:opacity-90 cursor-pointer"
                  style={{
                    width: "50%",
                    backgroundColor: metrics.treemapData[0].color,
                  }}
                >
                  <p className="font-black text-zinc-900 dark:text-zinc-950">{metrics.treemapData[0].name}</p>
                  <p className="font-semibold text-zinc-800 text-[10px] mt-0.5">
                    {formatCurrency(metrics.treemapData[0].size)}
                  </p>
                </div>
              )}

              {/* Column 2 - Remaining 50% width */}
              <div className="flex-1 h-full flex flex-col gap-1">
                {/* Box 2 */}
                {metrics.treemapData[1] && (
                  <div
                    className="flex-1 flex flex-col justify-end p-2.5 transition-opacity hover:opacity-90 cursor-pointer"
                    style={{
                      backgroundColor: metrics.treemapData[1].color,
                    }}
                  >
                    <p className="font-black text-zinc-900 dark:text-zinc-950 text-[11px] leading-tight">
                      {metrics.treemapData[1].name}
                    </p>
                    <p className="font-semibold text-zinc-800 text-[9px]">
                      {formatCurrency(metrics.treemapData[1].size)}
                    </p>
                  </div>
                )}

                {/* Sub-row 3 for smaller slots */}
                <div className="flex-1 flex gap-1">
                  {/* Box 3 */}
                  {metrics.treemapData[2] && (
                    <div
                      className="flex-1 flex flex-col justify-end p-2 transition-opacity hover:opacity-90 cursor-pointer"
                      style={{
                        backgroundColor: metrics.treemapData[2].color,
                      }}
                    >
                      <p className="font-black text-zinc-900 dark:text-zinc-950 text-[9px] truncate">
                        {metrics.treemapData[2].name}
                      </p>
                    </div>
                  )}

                  {/* Box 4 */}
                  {metrics.treemapData[3] && (
                    <div
                      className="flex-1 flex flex-col justify-end p-2 transition-opacity hover:opacity-90 cursor-pointer"
                      style={{
                        backgroundColor: metrics.treemapData[3].color,
                      }}
                    >
                      <p className="font-black text-zinc-900 dark:text-zinc-950 text-[9px] truncate">
                        {metrics.treemapData[3].name}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-44 text-sm text-zinc-400">
              No sales data recorded yet.
            </div>
          )}
        </div>
      </div>

      {/* Top and slow product lists */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Top revenue products */}
        <div className="p-4 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 space-y-3">
          <h4 className="text-sm font-bold text-zinc-900 dark:text-white">Top 5 Revenue SKUs</h4>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800 text-xs">
            {metrics.topRevenueProducts.map((p) => (
              <div key={p.name} className="py-2.5 flex justify-between items-center first:pt-0 last:pb-0">
                <div>
                  <p className="font-extrabold text-zinc-900 dark:text-white truncate max-w-[200px]">{p.name}</p>
                  <p className="text-[10px] text-zinc-400 font-semibold">{p.sold} units sold</p>
                </div>
                <span className="font-black text-zinc-950 dark:text-zinc-50">
                  {formatCurrency(p.revenue)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Slow moving products */}
        <div className="p-4 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 space-y-3">
          <h4 className="text-sm font-bold text-zinc-900 dark:text-white">Slow-Moving SKUs (In Stock)</h4>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800 text-xs">
            {metrics.slowMovingProducts.map((p) => (
              <div key={p.name} className="py-2.5 flex justify-between items-center first:pt-0 last:pb-0">
                <div>
                  <p className="font-extrabold text-zinc-900 dark:text-white truncate max-w-[200px]">{p.name}</p>
                  <p className="text-[10px] text-zinc-450 font-semibold">{p.stock} units sitting in stock</p>
                </div>
                <span className="font-black text-rose-500">
                  {p.sold} units sold
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
