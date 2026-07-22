"use client";

import React from "react";
import type { CashFlowStatement } from "@/lib/finance/types";

interface Props {
  cashFlow: CashFlowStatement;
}

export default function CashFlowCard({ cashFlow }: Props) {
  return (
    <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4 font-sans shadow-lg">
      <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2">
        <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Cash Flow Statement</h3>
        <span className="text-2xl">💸</span>
      </div>

      <div className="space-y-2 text-xs text-zinc-650 dark:text-zinc-350">
        <div className="flex justify-between">
          <span>Operating Activities Inflow</span>
          <span className="font-bold text-emerald-600">₹{cashFlow.operating.toLocaleString()}</span>
        </div>
        <div className="flex justify-between">
          <span>Investing Outlays</span>
          <span>₹{cashFlow.investing.toLocaleString()}</span>
        </div>
        <div className="flex justify-between">
          <span>Financing Inflows</span>
          <span>₹{cashFlow.financing.toLocaleString()}</span>
        </div>
        <div className="flex justify-between border-t border-zinc-200 dark:border-zinc-800 pt-3 mt-2 font-black text-sm text-zinc-900 dark:text-zinc-50">
          <span>Net Cash Position Change</span>
          <span className="text-indigo-650 dark:text-indigo-400">₹{cashFlow.netChange.toLocaleString()}</span>
        </div>
      </div>
    </div>
  );
}
export { CashFlowCard as CashFlowView };
