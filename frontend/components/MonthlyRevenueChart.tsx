"use client";

import React, { useMemo } from "react";
import { SalesOrder } from "@/types/api";
import { COMPLETED_STATUSES } from "@/lib/analytics";
import { formatCurrency } from "@/lib/utils/currency";
import { TrendingUp, TrendingDown } from "lucide-react";

interface Props {
  orders: SalesOrder[];
}

export default function MonthlyRevenueChart({ orders }: Props) {
  const monthlyData = useMemo(() => {
    const completed = orders.filter((o) => COMPLETED_STATUSES.has(o.status.toLowerCase()));
    
    // Group by YYYY-MM
    const groups: Record<string, { revenue: number; ordersCount: number }> = {};
    completed.forEach((o) => {
      const d = new Date(o.created_at);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (!groups[key]) groups[key] = { revenue: 0, ordersCount: 0 };
      groups[key].revenue += Number(o.total_amount || 0);
      groups[key].ordersCount += 1;
    });

    const sortedKeys = Object.keys(groups).sort();
    return sortedKeys.map((key, index) => {
      const current = groups[key];
      const prevKey = index > 0 ? sortedKeys[index - 1] : null;
      const prev = prevKey ? groups[prevKey] : null;
      
      let growth = 0;
      if (prev && prev.revenue > 0) {
        growth = ((current.revenue - prev.revenue) / prev.revenue) * 100;
      }

      const [year, month] = key.split("-");
      const label = new Date(Number(year), Number(month) - 1, 1).toLocaleDateString("en-IN", {
        month: "short",
        year: "numeric",
      });

      return {
        key,
        label,
        revenue: current.revenue,
        orders: current.ordersCount,
        growth,
      };
    });
  }, [orders]);

  if (monthlyData.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-sm" style={{ color: "var(--sr-text-muted)" }}>
        No historical sales orders completed yet.
      </div>
    );
  }

  const maxRevenue = Math.max(...monthlyData.map((d) => d.revenue), 1);
  const maxOrders = Math.max(...monthlyData.map((d) => d.orders), 1);

  return (
    <div className="space-y-6">
      {/* Visual Chart Bars */}
      <div className="relative h-44 w-full flex items-end justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-2">
        {monthlyData.map((d) => {
          const heightPct = (d.revenue / maxRevenue) * 100;
          return (
            <div key={d.key} className="flex-1 flex flex-col items-center group relative">
              {/* Tooltip on hover */}
              <div className="absolute bottom-full mb-2 hidden group-hover:block z-10 p-2.5 rounded-lg border text-xs bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-lg text-center w-28">
                <p className="font-bold mb-1 text-zinc-950 dark:text-zinc-50">{d.label}</p>
                <p className="text-zinc-500 font-semibold">Orders: {d.orders}</p>
                <p className="text-[#8CC0EB] font-bold">{formatCurrency(d.revenue)}</p>
                {d.growth !== 0 && (
                  <p className={`font-semibold flex items-center justify-center gap-0.5 mt-1 ${d.growth >= 0 ? "text-green-600" : "text-red-500"}`}>
                    {d.growth >= 0 ? `+${d.growth.toFixed(0)}%` : `${d.growth.toFixed(0)}%`}
                  </p>
                )}
              </div>

              {/* Bar column */}
              <div
                className="w-full rounded-t-lg transition-all duration-300 group-hover:opacity-90"
                style={{
                  height: `${Math.max(heightPct, 6)}%`,
                  backgroundColor: "var(--sr-primary)",
                }}
              />
              <span className="text-[10px] font-bold mt-2 truncate w-full text-center text-zinc-400">
                {d.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Structured stats listing */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {monthlyData.map((d) => (
          <div
            key={d.key}
            className="flex items-center justify-between p-3.5 rounded-xl border"
            style={{
              backgroundColor: "var(--sr-surface)",
              borderColor: "var(--sr-border-subtle)",
            }}
          >
            <div>
              <p className="text-xs font-bold text-zinc-450 uppercase tracking-wider">{d.label}</p>
              <h4 className="text-base font-extrabold text-zinc-950 dark:text-zinc-50 mt-1">
                {formatCurrency(d.revenue)}
              </h4>
              <p className="text-xs font-medium text-zinc-400 mt-0.5">{d.orders} orders processed</p>
            </div>
            {d.growth !== 0 ? (
              <div
                className={`flex items-center gap-1 text-xs font-black px-2 py-1 rounded-lg ${
                  d.growth >= 0
                    ? "bg-emerald-100/60 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400"
                    : "bg-rose-100/60 text-rose-750 dark:bg-rose-950/20 dark:text-rose-450"
                }`}
              >
                {d.growth >= 0 ? (
                  <>
                    <TrendingUp className="w-3.5 h-3.5" />
                    +{d.growth.toFixed(1)}%
                  </>
                ) : (
                  <>
                    <TrendingDown className="w-3.5 h-3.5" />
                    {d.growth.toFixed(1)}%
                  </>
                )}
              </div>
            ) : (
              <span className="text-xs font-bold text-zinc-400">Baseline</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
