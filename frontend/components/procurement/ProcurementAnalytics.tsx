"use client";

import React from "react";
import type { ProcurementAnalyticsResult } from "@/lib/procurement/types";

interface Props {
  analytics: ProcurementAnalyticsResult;
}

export default function ProcurementAnalytics({ analytics }: Props) {
  const { kpis, charts } = analytics;

  return (
    <div className="space-y-6">
      {/* Category Spend Chart Block */}
      {charts.spendByCategory.length > 0 && (
        <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4">
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Spend Distribution by Category</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {charts.spendByCategory.map((c) => {
              const maxVal = charts.spendByCategory[0]?.value || 1;
              const pct = Math.round((c.value / maxVal) * 100);
              return (
                <div key={c.name} className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-850/40 border border-zinc-100 dark:border-zinc-800 flex flex-col justify-between">
                  <div>
                    <span className="text-xs text-zinc-400 font-medium uppercase tracking-wider">{c.name}</span>
                    <h4 className="text-lg font-extrabold text-zinc-800 dark:text-zinc-100 mt-1">₹{c.value.toLocaleString()}</h4>
                  </div>
                  <div className="w-full bg-zinc-200 dark:bg-zinc-700 h-1.5 rounded-full overflow-hidden mt-3">
                    <div className="bg-indigo-600 h-full rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Analytics KPI details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-3">
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Efficiency KPIs</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between border-b border-zinc-100 dark:border-zinc-800 pb-1.5">
              <span className="text-zinc-500">Average Lead Time</span>
              <span className="font-semibold text-zinc-800 dark:text-zinc-100">{kpis.averageLeadTime} Days</span>
            </div>
            <div className="flex justify-between border-b border-zinc-100 dark:border-zinc-800 pb-1.5">
              <span className="text-zinc-500">PO Cycle Time</span>
              <span className="font-semibold text-zinc-800 dark:text-zinc-100">{kpis.averagePOCycleTime} Days</span>
            </div>
            <div className="flex justify-between border-b border-zinc-100 dark:border-zinc-800 pb-1.5">
              <span className="text-zinc-500">Approval Turnaround Time</span>
              <span className="font-semibold text-zinc-800 dark:text-zinc-100">{kpis.approvalTurnaroundTime} Days</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Receiving Efficiency</span>
              <span className="font-semibold text-zinc-800 dark:text-zinc-100">{kpis.receivingEfficiency}%</span>
            </div>
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-3">
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Cost & Savings Optimization</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between border-b border-zinc-100 dark:border-zinc-800 pb-1.5">
              <span className="text-zinc-500">Total Purchase Savings</span>
              <span className="font-semibold text-emerald-600">₹{kpis.costSavings.toLocaleString()}</span>
            </div>
            <div className="flex justify-between border-b border-zinc-100 dark:border-zinc-800 pb-1.5">
              <span className="text-zinc-500">Supplier-Funded Rebates</span>
              <span className="font-semibold text-emerald-600">₹{kpis.rebateSavings.toLocaleString()}</span>
            </div>
            <div className="flex justify-between border-b border-zinc-100 dark:border-zinc-800 pb-1.5">
              <span className="text-zinc-500">Fill Rate Accuracy</span>
              <span className="font-semibold text-zinc-800 dark:text-zinc-100">{kpis.fillRate}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Outstanding Liabilities</span>
              <span className="font-semibold text-amber-600">₹{kpis.outstandingLiabilities.toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
