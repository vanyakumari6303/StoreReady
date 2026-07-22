"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PageHeader, useToast, SectionCard } from "@/components/ui";
import { LocalCrmRepository } from "@/lib/crm/client-repository";
import { createCrmEngine } from "@/lib/crm/crm-engine";
import { runCrmBenchmark, type CrmBenchmarkReport } from "@/lib/crm/engine/benchmark";
import type { LoyaltyProfile, CustomerCLV } from "@/lib/crm/types";
import CustomerAnalytics from "@/components/crm/CustomerAnalytics";

const repository = new LocalCrmRepository();
const engine = createCrmEngine({ repository });

const mockCrmCustomers = ["cust_1", "cust_2", "cust_3"];

export default function CrmAnalyticsOverviewPage() {
  const { toast } = useToast();
  const [profiles, setProfiles] = useState<LoyaltyProfile[]>([]);
  const [clvs, setClvs] = useState<CustomerCLV[]>([]);
  const [loading, setLoading] = useState(true);
  const [benchReport, setBenchReport] = useState<CrmBenchmarkReport | null>(null);
  const [runningBench, setRunningBench] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [p, c] = await Promise.all([
        Promise.all(mockCrmCustomers.map((id) => repository.getProfile(id))),
        Promise.all(mockCrmCustomers.map((id) => engine.calculateCLV(id))),
      ]);
      setProfiles(p);
      setClvs(c);
    } catch {
      toast("Failed to load analytics metric details.", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function handleTriggerBenchmark() {
    setRunningBench(true);
    setTimeout(() => {
      try {
        const report = runCrmBenchmark(10000);
        setBenchReport(report);
        toast("CRM calculation stress test completed successfully.", "success");
      } catch {
        toast("Stress test profiling failed.", "error");
      } finally {
        setRunningBench(false);
      }
    }, 100);
  }

  if (loading) {
    return <div className="p-6">Loading analytics KPIs...</div>;
  }

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="CRM Intelligence Analytics" subtitle="RFM metrics, segmentation, and calculations profiling" />
      <CustomerAnalytics profiles={profiles} clvs={clvs} />

      {/* CLV Ledger Detail */}
      <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-zinc-50 dark:bg-zinc-900/60 text-zinc-500 text-xs uppercase tracking-wider text-left border-b border-zinc-200 dark:border-zinc-800">
              <th className="px-4 py-3">Member</th>
              <th className="px-4 py-3 text-right">LTV Spend</th>
              <th className="px-4 py-3 text-right">Order Count</th>
              <th className="px-4 py-3 text-right">AOV Ticket</th>
              <th className="px-4 py-3 text-center">Health Score</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {clvs.map((c, idx) => (
              <tr key={c.customerId}>
                <td className="px-4 py-3 font-semibold text-zinc-800 dark:text-zinc-100">
                  {c.customerId === "cust_1" ? "Amit Sharma" : c.customerId === "cust_2" ? "Priya Patel" : "Rohan Das"}
                </td>
                <td className="px-4 py-3 text-right font-semibold text-zinc-700 dark:text-zinc-300">₹{c.totalRevenue.toLocaleString()}</td>
                <td className="px-4 py-3 text-right text-zinc-500">{c.totalOrders} Sales</td>
                <td className="px-4 py-3 text-right text-zinc-500">₹{Math.round(c.averageOrderValue).toLocaleString()}</td>
                <td className="px-4 py-3 text-center text-emerald-650 font-bold">{c.healthScore} / 100</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Benchmark Profile */}
      <SectionCard title="CRM Calculation Performance Stress Test">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-zinc-500">
              Simulate scoring matrices calculations for 10,000 loyalty profiles and RFM segmentation.
            </p>
            {benchReport && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-3 bg-zinc-50 dark:bg-zinc-850/40 p-4 rounded-xl text-xs font-mono">
                <div>Total Duration: <strong className="text-zinc-850 dark:text-zinc-100">{benchReport.totalDurationMs} ms</strong></div>
                <div>Avg Latency/Cust: <strong className="text-zinc-850 dark:text-zinc-100">{benchReport.averageLatencyMs} ms</strong></div>
                <div>Loyalty run: <strong className="text-zinc-850 dark:text-zinc-100">{benchReport.loyaltyTimeMs} ms</strong></div>
                <div>Recommendations: <strong className="text-zinc-850 dark:text-zinc-100">{benchReport.recommendationTimeMs} ms</strong></div>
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
