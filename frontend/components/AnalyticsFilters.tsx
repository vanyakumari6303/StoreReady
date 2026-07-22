"use client";

import React from "react";
import { AnalyticsTimeRange, TIME_RANGE_OPTIONS } from "@/lib/analytics";
import { Download, Info, CheckSquare, Square, RefreshCw } from "lucide-react";

interface Props {
  timeRange: AnalyticsTimeRange;
  setTimeRange: (range: AnalyticsTimeRange) => void;
  simulationEnabled: boolean;
  setSimulationEnabled: (val: boolean) => void;
  onOpenExport: () => void;
  onOpenInfo: () => void;
  onRefresh: () => void;
  hasOrders: boolean;
  isSimulating: boolean;
}

export default function AnalyticsFilters({
  timeRange,
  setTimeRange,
  simulationEnabled,
  setSimulationEnabled,
  onOpenExport,
  onOpenInfo,
  onRefresh,
  hasOrders,
  isSimulating,
}: Props) {
  return (
    <div
      className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-2xl border shadow-xs"
      style={{
        backgroundColor: "var(--sr-surface)",
        borderColor: "var(--sr-border)",
      }}
    >
      {/* Date preset selectors */}
      <div className="flex flex-wrap items-center gap-1.5">
        {TIME_RANGE_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            onClick={() => setTimeRange(opt.value)}
            className={`px-3.5 py-2 rounded-lg text-xs font-black transition-all ${
              timeRange === opt.value
                ? "shadow-xs"
                : "text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
            }`}
            style={{
              backgroundColor: timeRange === opt.value ? "var(--sr-primary)" : "transparent",
              color: timeRange === opt.value ? "#2D3748" : undefined,
            }}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Action triggers (Simulator, Info, Export) */}
      <div className="flex flex-wrap items-center gap-3.5">
        {/* Large Dataset Simulator Toggle */}
        <button
          type="button"
          onClick={() => setSimulationEnabled(!simulationEnabled)}
          className="flex items-center gap-2 text-xs font-bold text-zinc-650 dark:text-zinc-350 hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors"
        >
          {simulationEnabled ? (
            <CheckSquare className="w-4.5 h-4.5 text-[#8CC0EB]" />
          ) : (
            <Square className="w-4.5 h-4.5 text-zinc-400" />
          )}
          <span>Simulate 10k Orders</span>
          {isSimulating && <span className="animate-pulse text-[10px] text-zinc-400 font-medium">(Duplicating...)</span>}
        </button>

        {/* Info Trigger */}
        <button
          onClick={onOpenInfo}
          className="p-2 rounded-xl border hover:bg-zinc-50 dark:hover:bg-zinc-850 text-zinc-600 dark:text-zinc-400 transition-colors"
          style={{ borderColor: "var(--sr-border)" }}
          title="About These Metrics"
        >
          <Info className="w-4.5 h-4.5" />
        </button>

        {/* Refresh Trigger */}
        <button
          onClick={onRefresh}
          className="p-2 rounded-xl border hover:bg-zinc-50 dark:hover:bg-zinc-850 text-zinc-600 dark:text-zinc-400 transition-colors"
          style={{ borderColor: "var(--sr-border)" }}
          title="Refresh Data"
        >
          <RefreshCw className="w-4.5 h-4.5" />
        </button>

        {/* Export Modal trigger */}
        <button
          onClick={onOpenExport}
          disabled={!hasOrders}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white transition-all bg-zinc-950 dark:bg-zinc-800 border border-zinc-900 dark:border-zinc-750 hover:bg-zinc-900 dark:hover:bg-zinc-700 disabled:opacity-50"
        >
          <Download className="w-4.5 h-4.5" /> Export Report
        </button>
      </div>
    </div>
  );
}
