"use client";

import React from "react";
import { formatCurrency } from "@/lib/utils/currency";
import { EyeOff } from "lucide-react";

interface Props {
  timeFilterLabel: string;
  revenue: number;
  ordersCount: number;
  customersCount: number;
  productsCount: number;
  simulationActive: boolean;
}

export default function DashboardSnapshot({
  timeFilterLabel,
  revenue,
  ordersCount,
  customersCount,
  productsCount,
  simulationActive,
}: Props) {
  const generatedDate = new Date().toLocaleString("en-IN");

  return (
    <div
      className="p-4 rounded-2xl border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-xs"
      style={{
        backgroundColor: "var(--sr-surface)",
        borderColor: "var(--sr-border)",
      }}
    >
      <div className="space-y-1">
        <p className="font-extrabold text-zinc-950 dark:text-white text-sm">Dashboard Overview Snapshot</p>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-zinc-400 font-semibold">
          <span>Active Period: <b className="text-zinc-500">{timeFilterLabel}</b></span>
          <span>•</span>
          <span>Computed: {generatedDate}</span>
          {simulationActive && (
            <>
              <span>•</span>
              <span className="text-[#8CC0EB] font-bold">Simulated Dataset Active</span>
            </>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-bold text-zinc-650 dark:text-zinc-350">
        <div>
          Revenue: <span className="text-zinc-950 dark:text-zinc-50 font-black">{formatCurrency(revenue)}</span>
        </div>
        <div>
          Orders: <span className="text-zinc-950 dark:text-zinc-50 font-black">{ordersCount}</span>
        </div>
        <div>
          Customers: <span className="text-zinc-950 dark:text-zinc-50 font-black">{customersCount}</span>
        </div>
        <div>
          Products: <span className="text-zinc-950 dark:text-zinc-50 font-black">{productsCount}</span>
        </div>
      </div>
    </div>
  );
}
