"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PageHeader, useToast } from "@/components/ui";
import { LocalPosRepository } from "@/lib/pos/pos-repository";
import { createPosEngine } from "@/lib/pos/pos-engine";
import PosAnalyticsCard from "@/components/pos/PosAnalyticsCard";

const repository = new LocalPosRepository();
const posEngine = createPosEngine({ repository });

export default function PosAnalyticsPage() {
  const { toast } = useToast();
  const [stats, setStats] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const tenantId = typeof window !== "undefined" ? localStorage.getItem("auth_tenant") || "default" : "default";

  const loadAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      const res = await posEngine.calculateAnalytics(tenantId);
      setStats(res);
    } catch {
      toast("Failed to load POS metrics.", "error");
    } finally {
      setLoading(false);
    }
  }, [tenantId, toast]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  if (loading || !stats) {
    return <div className="p-6">Loading analytics data...</div>;
  }

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="POS Analytics & Performance" subtitle="Real-time shift metrics and cashier totals summary" />
      <PosAnalyticsCard analytics={stats} />

      {/* Payment Mix Chart visual */}
      {stats.paymentMix && (
        <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4">
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Sales Revenue Allocation by Payment Type</h3>
          <div className="space-y-3">
            {Object.entries(stats.paymentMix).map(([method, amount]: [string, any]) => {
              const maxVal = Math.max(...Object.values(stats.paymentMix) as number[]) || 1;
              const pct = (amount / maxVal) * 100;
              return (
                <div key={method} className="flex items-center gap-3">
                  <span className="text-xs text-zinc-650 dark:text-zinc-350 w-24 uppercase font-bold">{method}</span>
                  <div className="flex-1 h-4 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                    <div className="h-full bg-indigo-650 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-xs font-bold text-zinc-850 dark:text-zinc-100 w-20 text-right">
                    ₹{amount.toLocaleString()}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
