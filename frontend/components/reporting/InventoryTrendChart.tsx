"use client";

import React from "react";

export default function InventoryTrendChart() {
  return (
    <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4 font-sans shadow-lg">
      <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Inventory Stock Turnover</h3>
      <div className="h-40 flex items-end justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-2">
        <div className="flex-1 bg-amber-200 dark:bg-amber-950/30 h-24 rounded-t" />
        <div className="flex-1 bg-amber-300 dark:bg-amber-900/40 h-20 rounded-t" />
        <div className="flex-1 bg-amber-400 dark:bg-amber-850/60 h-28 rounded-t" />
        <div className="flex-1 bg-amber-500 h-16 rounded-t" />
      </div>
      <div className="flex justify-between text-[10px] text-zinc-400 font-bold uppercase">
        <span>Q1</span>
        <span>Q2</span>
        <span>Q3</span>
        <span>Q4</span>
      </div>
    </div>
  );
}
export { InventoryTrendChart as InventoryGraph };
