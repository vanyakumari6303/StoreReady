"use client";

import React, { useState } from "react";
import { runAdminBenchmark, AdminBenchmarkReport } from "@/lib/admin/engine/benchmark";

export default function AdminAnalytics() {
  const [benchReport, setBenchReport] = useState<AdminBenchmarkReport | null>(null);
  const [running, setRunning] = useState(false);

  const handleBenchmark = () => {
    setRunning(true);
    setBenchReport(null);
    setTimeout(() => {
      const report = runAdminBenchmark(1000);
      setBenchReport(report);
      setRunning(false);
    }, 100);
  };

  return (
    <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4 font-sans shadow-lg">
      <div className="flex items-center justify-between border-b border-zinc-150 pb-2">
        <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Administration Performance Diagnostics</h3>
        <button
          onClick={handleBenchmark}
          disabled={running}
          className="px-3.5 py-2 bg-indigo-650 text-white rounded-xl text-xs font-semibold disabled:opacity-50 hover:bg-indigo-700"
        >
          {running ? "Running…" : "Run RBAC Benchmark"}
        </button>
      </div>
      {benchReport && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-zinc-50 dark:bg-zinc-850/40 p-4 rounded-xl text-xs font-mono">
          <div>Iterations: <strong className="text-zinc-900 dark:text-zinc-50">{benchReport.iterations.toLocaleString()}</strong></div>
          <div>Total: <strong className="text-zinc-900 dark:text-zinc-50">{benchReport.totalDurationMs} ms</strong></div>
          <div>Avg Latency: <strong className="text-zinc-900 dark:text-zinc-50">{benchReport.averageLatencyMs} ms</strong></div>
          <div>Perm Checks: <strong className="text-indigo-650 dark:text-indigo-400">{benchReport.permissionChecksCount.toLocaleString()}</strong></div>
        </div>
      )}
    </div>
  );
}
export { AdminAnalytics as AdminBenchmarkView };
