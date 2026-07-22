"use client";

import React, { useState, useEffect } from "react";
import { PageHeader, useToast, SectionCard } from "@/components/ui";
import { LocalFinanceRepository } from "@/lib/finance/finance-repository";
import { createFinanceEngine } from "@/lib/finance/finance-engine";
import { analyticsPluginRegistry } from "@/lib/finance/engine/analytics";
import { runFinanceBenchmark, type FinanceBenchmarkReport } from "@/lib/finance/engine/benchmark";
import type { Account } from "@/lib/finance/types";

const repository = new LocalFinanceRepository();
const engine = createFinanceEngine({ repository });

export default function FinanceAnalyticsPage() {
  const { toast } = useToast();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [ratios, setRatios] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [benchReport, setBenchReport] = useState<FinanceBenchmarkReport | null>(null);
  const [runningBench, setRunningBench] = useState(false);

  const tenantId = typeof window !== "undefined" ? localStorage.getItem("auth_tenant") || "default" : "default";

  async function loadData() {
    try {
      setLoading(true);
      const accList = await repository.getAccounts(tenantId);
      setAccounts(accList);
      const calcRatios = analyticsPluginRegistry.calculateAll(accList);
      setRatios(calcRatios);
    } catch {
      toast("Failed to compute analytics ratios.", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function handleTriggerBenchmark() {
    setRunningBench(true);
    setTimeout(() => {
      try {
        const report = runFinanceBenchmark(10000);
        setBenchReport(report);
        toast("General ledger posting stress test completed.", "success");
      } catch {
        toast("Finance benchmark profiling failed.", "error");
      } finally {
        setRunningBench(false);
      }
    }, 100);
  }

  if (loading) {
    return <div className="p-6">Loading financial ratios...</div>;
  }

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="Financial Analytics & Ratios" subtitle="Liquidity, working capital, and profit margins indicators" />

      {/* Analytics Ratios list */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
          <span className="text-xs text-zinc-400 font-semibold block uppercase tracking-wider">Working Capital</span>
          <h4 className="text-2xl font-black text-indigo-650 dark:text-indigo-400 mt-2">
            ₹{(ratios.working_capital || 0).toLocaleString()}
          </h4>
          <p className="text-[10px] text-zinc-400 mt-1">Current Assets minus Current Liabilities</p>
        </div>

        <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
          <span className="text-xs text-zinc-400 font-semibold block uppercase tracking-wider">Current Ratio</span>
          <h4 className="text-2xl font-black text-zinc-850 dark:text-zinc-50 mt-2">
            {ratios.current_ratio || "0.0"}
          </h4>
          <p className="text-[10px] text-zinc-400 mt-1">Standard liquidity measure (Target &gt; 1.5)</p>
        </div>

        <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
          <span className="text-xs text-zinc-400 font-semibold block uppercase tracking-wider">Quick Acid Ratio</span>
          <h4 className="text-2xl font-black text-zinc-850 dark:text-zinc-50 mt-2">
            {ratios.quick_ratio || "0.0"}
          </h4>
          <p className="text-[10px] text-zinc-400 mt-1">Cash &amp; Receivables relative to Liabilities</p>
        </div>
      </div>

      {/* Benchmark Profile */}
      <SectionCard title="General Ledger Posting Stress Test">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-zinc-500">
              Simulate balanced double-entry postings for 10,000 journals.
            </p>
            {benchReport && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-3 bg-zinc-50 dark:bg-zinc-850/40 p-4 rounded-xl text-xs font-mono">
                <div>Total Duration: <strong className="text-zinc-850 dark:text-zinc-100">{benchReport.totalDurationMs} ms</strong></div>
                <div>Avg Latency/Post: <strong className="text-zinc-850 dark:text-zinc-100">{benchReport.averageLatencyMs} ms</strong></div>
                <div>Posting run: <strong className="text-zinc-850 dark:text-zinc-100">{benchReport.postingDurationMs} ms</strong></div>
                <div>Report calculations: <strong className="text-zinc-850 dark:text-zinc-100">{benchReport.reportGenerationDurationMs} ms</strong></div>
              </div>
            )}
          </div>
          <button
            onClick={handleTriggerBenchmark}
            disabled={runningBench}
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-indigo-650 text-white disabled:opacity-50"
          >
            {runningBench ? "Running..." : "Run Performance Profiling"}
          </button>
        </div>
      </SectionCard>
    </div>
  );
}
