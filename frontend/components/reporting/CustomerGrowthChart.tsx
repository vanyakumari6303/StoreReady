"use client";

import React from "react";

export default function CustomerGrowthChart() {
  return (
    <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4 font-sans shadow-lg">
      <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Customer Base Growth</h3>
      <div className="h-40 flex items-end justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-2">
        <div className="flex-1 bg-teal-200 dark:bg-teal-950/30 h-12 rounded-t" />
        <div className="flex-1 bg-teal-350 bg-teal-300 dark:bg-teal-900/40 h-20 rounded-t" />
        <div className="flex-1 bg-teal-400 dark:bg-teal-850/60 h-24 rounded-t" />
        <div className="flex-1 bg-teal-650 h-32 rounded-t" />
      </div>
      <div className="flex justify-between text-[10px] text-zinc-400 font-bold uppercase">
        <span>Jan</span>
        <span>Feb</span>
        <span>Mar</span>
        <span>Apr</span>
      </div>
    </div>
  );
}
export { CustomerGrowthChart as CustomerGrowthGraph };
