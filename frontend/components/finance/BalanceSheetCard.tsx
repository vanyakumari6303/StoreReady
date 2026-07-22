"use client";

import React from "react";
import type { BalanceSheet } from "@/lib/finance/types";

interface Props {
  sheet: BalanceSheet;
}

export default function BalanceSheetCard({ sheet }: Props) {
  const isEquationBalanced = Math.abs(sheet.assets - (sheet.liabilities + sheet.equity)) < 0.01;

  return (
    <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4 font-sans shadow-lg">
      <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2">
        <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">General Balance Sheet</h3>
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
          isEquationBalanced ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-500"
        }`}>
          {isEquationBalanced ? "✓ Equation Balanced" : "✕ Out of Balance"}
        </span>
      </div>

      <div className="space-y-3 text-xs">
        <div className="flex justify-between font-bold py-1 border-b border-zinc-50 dark:border-zinc-850">
          <span>Assets (Total Debit Value)</span>
          <span className="text-indigo-650 dark:text-indigo-400">₹{sheet.assets.toLocaleString()}</span>
        </div>
        <div className="flex justify-between py-1">
          <span>Liabilities (External Obligations)</span>
          <span>₹{sheet.liabilities.toLocaleString()}</span>
        </div>
        <div className="flex justify-between py-1">
          <span>Equity Owners Capital</span>
          <span>₹{sheet.equity.toLocaleString()}</span>
        </div>
        <div className="flex justify-between font-bold py-1 border-t border-zinc-250 pt-2 text-zinc-850 dark:text-zinc-50">
          <span>Total Liabilities & Equity</span>
          <span>₹{(sheet.liabilities + sheet.equity).toLocaleString()}</span>
        </div>
      </div>
    </div>
  );
}
export { BalanceSheetCard as BalanceSheetView };
