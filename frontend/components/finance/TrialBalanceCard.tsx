"use client";

import React from "react";
import type { TrialBalance } from "@/lib/finance/types";

interface Props {
  trialBalance: TrialBalance;
}

export default function TrialBalanceCard({ trialBalance }: Props) {
  const isBalanced = Math.abs(trialBalance.totalDebit - trialBalance.totalCredit) < 0.01;

  return (
    <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4 font-sans shadow-lg">
      <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2">
        <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Trial Balance Aggregation</h3>
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
          isBalanced ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-500"
        }`}>
          {isBalanced ? "✓ Balanced" : "✕ Unbalanced"}
        </span>
      </div>

      <div className="space-y-2 max-h-52 overflow-y-auto">
        {trialBalance.items.map((item) => (
          <div key={item.accountCode} className="flex justify-between text-xs py-1 border-b border-zinc-50 dark:border-zinc-850 last:border-0">
            <span className="text-zinc-650 dark:text-zinc-350">{item.accountName} ({item.accountCode})</span>
            <div className="flex gap-4 font-mono font-semibold">
              <span className="text-emerald-650 w-20 text-right">{item.debit > 0 ? `₹${item.debit.toLocaleString()}` : "—"}</span>
              <span className="text-red-550 w-20 text-right">{item.credit > 0 ? `₹${item.credit.toLocaleString()}` : "—"}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex justify-between font-black text-sm">
        <span>Trial Total Summary</span>
        <div className="flex gap-4 font-mono">
          <span className="text-emerald-600 w-20 text-right">₹{trialBalance.totalDebit.toLocaleString()}</span>
          <span className="text-red-500 w-20 text-right">₹{trialBalance.totalCredit.toLocaleString()}</span>
        </div>
      </div>
    </div>
  );
}
export { TrialBalanceCard as TrialBalanceView };
