"use client";

import React from "react";

export default function RevenueChart() {
  return (
    <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4 font-sans shadow-lg">
      <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Revenue Trend</h3>
      <div className="h-40 flex items-end justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-2">
        <div className="flex-1 bg-indigo-200 dark:bg-indigo-950/30 h-10 rounded-t" title="April" />
        <div className="flex-1 bg-indigo-300 dark:bg-indigo-900/40 h-20 rounded-t" title="May" />
        <div className="flex-1 bg-indigo-400 dark:bg-indigo-850/60 h-28 rounded-t" title="June" />
        <div className="flex-1 bg-indigo-650 h-36 rounded-t" title="July" />
      </div>
      <div className="flex justify-between text-[10px] text-zinc-400 font-bold uppercase tracking-wider">
        <span>April</span>
        <span>May</span>
        <span>June</span>
        <span>July</span>
      </div>
    </div>
  );
}
export { RevenueChart as RevenueGraph };
