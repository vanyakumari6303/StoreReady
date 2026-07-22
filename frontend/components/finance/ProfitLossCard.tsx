"use client";

import React from "react";
import type { ProfitAndLossReport } from "@/lib/finance/types";

interface Props {
  report: ProfitAndLossReport;
}

export default function ProfitLossCard({ report }: Props) {
  const profitMargin = report.revenue > 0 ? ((report.netProfit / report.revenue) * 100).toFixed(1) : "0.0";

  return (
    <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4 font-sans shadow-lg">
      <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2">
        <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Profit & Loss Statement (P&L)</h3>
        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider bg-indigo-50 text-indigo-650">
          Margin: {profitMargin}%
        </span>
      </div>

      <div className="space-y-2 text-xs text-zinc-650 dark:text-zinc-350">
        <div className="flex justify-between">
          <span>Gross Sales Revenue</span>
          <span className="font-bold text-zinc-850 dark:text-zinc-50">₹{report.revenue.toLocaleString()}</span>
        </div>
        <div className="flex justify-between">
          <span>Cost of Goods Sold (COGS)</span>
          <span className="font-bold text-red-500">-₹{report.cogs.toLocaleString()}</span>
        </div>
        <div className="flex justify-between border-t border-zinc-50 dark:border-zinc-850 pt-2 font-bold text-zinc-800 dark:text-zinc-200">
          <span>Gross Profit Margin</span>
          <span>₹{report.grossProfit.toLocaleString()}</span>
        </div>
        <div className="flex justify-between">
          <span>Operating Expenses</span>
          <span className="font-bold text-red-500">-₹{report.expenses.toLocaleString()}</span>
        </div>
        <div className="flex justify-between border-t border-zinc-200 dark:border-zinc-800 pt-3 mt-2 font-black text-sm text-zinc-900 dark:text-zinc-50">
          <span>Net Operating Income</span>
          <span className={report.netProfit >= 0 ? "text-emerald-650" : "text-red-500"}>
            ₹{report.netProfit.toLocaleString()}
          </span>
        </div>
      </div>
    </div>
  );
}
export { ProfitLossCard as ProfitLossView };
