"use client";

import React from "react";
import type { PerformanceForecast } from "@/lib/reporting/types";

interface Props {
  forecast: PerformanceForecast;
}

export default function ForecastCard({ forecast }: Props) {
  return (
    <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4 font-sans shadow-lg">
      <div className="flex justify-between items-center border-b border-zinc-150 pb-2">
        <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">{forecast.metricName}</h3>
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
          forecast.trendDirection === "up" ? "bg-emerald-50 text-emerald-600" : "bg-zinc-50 text-zinc-500"
        }`}>
          Trend: {forecast.trendDirection}
        </span>
      </div>

      <div className="space-y-2 text-xs">
        <div className="flex justify-between">
          <span className="text-zinc-500">Historical average:</span>
          <span className="font-bold text-zinc-800 dark:text-zinc-100">
            {forecast.historicalValues.join(" ➔ ")}
          </span>
        </div>
        <div className="flex justify-between border-t border-zinc-50 dark:border-zinc-850 pt-2 text-indigo-650 dark:text-indigo-400 font-bold">
          <span>Statistical projection (MA-3):</span>
          <span>{forecast.projectedValues.join(" ➔ ")}</span>
        </div>
      </div>
    </div>
  );
}
export { ForecastCard as ForecastTrendView };
