"use client";

import React from "react";

interface Props {
  report: { totalDurationMs: number; averageLatencyMs: number; aggregationDurationMs: number; kpiDurationMs: number };
}

export default function BenchmarkCard({ report }: Props) {
  return (
    <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-850/10 font-mono text-xs shadow-inner">
      <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2 font-sans">Stress Test Profiling Diagnostics</h3>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-zinc-650 dark:text-zinc-300">
        <div>Total Run: <strong className="text-zinc-900 dark:text-zinc-50">{report.totalDurationMs} ms</strong></div>
        <div>Avg Latency: <strong className="text-zinc-900 dark:text-zinc-50">{report.averageLatencyMs} ms</strong></div>
        <div>Aggregations: <strong className="text-zinc-900 dark:text-zinc-50">{report.aggregationDurationMs} ms</strong></div>
        <div>KPI Rollup: <strong className="text-indigo-650 dark:text-indigo-400">{report.kpiDurationMs} ms</strong></div>
      </div>
    </div>
  );
}
export { BenchmarkCard as BenchmarkDiagnosticsView };
