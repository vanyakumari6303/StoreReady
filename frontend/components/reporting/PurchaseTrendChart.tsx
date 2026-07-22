"use client";

import React from "react";

export default function PurchaseTrendChart() {
  return (
    <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4 font-sans shadow-lg">
      <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Procurement Outlays Trend</h3>
      <div className="h-40 flex items-end justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-2">
        <div className="flex-1 bg-indigo-200 dark:bg-indigo-950/30 h-16 rounded-t" />
        <div className="flex-1 bg-indigo-300 dark:bg-indigo-900/40 h-28 rounded-t" />
        <div className="flex-1 bg-indigo-400 dark:bg-indigo-850/60 h-24 rounded-t" />
        <div className="flex-1 bg-indigo-650 h-36 rounded-t" />
      </div>
      <div className="flex justify-between text-[10px] text-zinc-400 font-bold uppercase">
        <span>Quarter 1</span>
        <span>Quarter 2</span>
        <span>Quarter 3</span>
        <span>Quarter 4</span>
      </div>
    </div>
  );
}
export { PurchaseTrendChart as ProcurementGraph };
