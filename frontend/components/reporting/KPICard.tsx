"use client";

import React from "react";

interface Props {
  title: string;
  value: string;
  change: string;
  trend: "up" | "down" | "flat";
}

export default function KPICard({ title, value, change, trend }: Props) {
  return (
    <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-3 font-sans shadow-md">
      <span className="text-xs text-zinc-450 dark:text-zinc-400 font-bold uppercase tracking-wider block">
        {title}
      </span>
      <h4 className="text-2xl font-black text-zinc-900 dark:text-zinc-50 tracking-tight">
        {value}
      </h4>
      <div className="flex items-center gap-1.5 text-xs">
        <span className={trend === "up" ? "text-emerald-600" : trend === "down" ? "text-red-500" : "text-zinc-500"}>
          {trend === "up" ? "▲" : trend === "down" ? "▼" : "●"}
        </span>
        <span className="text-zinc-500">{change}</span>
      </div>
    </div>
  );
}
export { KPICard as KPIWidget };
