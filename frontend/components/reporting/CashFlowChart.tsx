"use client";

import React from "react";

export default function CashFlowChart() {
  return (
    <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4 font-sans shadow-lg">
      <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Cash Position Analysis</h3>
      <div className="h-40 flex items-end justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-2">
        <div className="flex-1 bg-purple-250 bg-purple-200 dark:bg-purple-950/30 h-10 rounded-t" />
        <div className="flex-1 bg-purple-300 dark:bg-purple-900/40 h-16 rounded-t" />
        <div className="flex-1 bg-purple-400 dark:bg-purple-850/60 h-24 rounded-t" />
        <div className="flex-1 bg-purple-600 h-28 rounded-t" />
      </div>
      <div className="flex justify-between text-[10px] text-zinc-400 font-bold uppercase">
        <span>Week 1</span>
        <span>Week 2</span>
        <span>Week 3</span>
        <span>Week 4</span>
      </div>
    </div>
  );
}
export { CashFlowChart as CashFlowGraph };
