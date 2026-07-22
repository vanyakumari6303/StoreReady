"use client";

import React from "react";
import PageHeader from "@/components/ui/PageHeader";
import AdminAnalytics from "@/components/admin/AdminAnalytics";

export default function AnalyticsPage() {
  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="Platform Analytics & Diagnostics" subtitle="RBAC benchmark suites and performance monitoring" />
      <AdminAnalytics />
      <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-3">
        <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-150 pb-2">Performance SLA Targets</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div className="text-center p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/20">
            <div className="text-lg font-black text-emerald-700">&lt;1ms</div>
            <div className="text-[10px] text-zinc-500 font-bold">Permission Check</div>
          </div>
          <div className="text-center p-3 rounded-xl bg-blue-50 dark:bg-blue-950/20">
            <div className="text-lg font-black text-blue-700">&lt;5ms</div>
            <div className="text-[10px] text-zinc-500 font-bold">Session Validation</div>
          </div>
          <div className="text-center p-3 rounded-xl bg-purple-50 dark:bg-purple-950/20">
            <div className="text-lg font-black text-purple-700">10K+</div>
            <div className="text-[10px] text-zinc-500 font-bold">Concurrent Users</div>
          </div>
          <div className="text-center p-3 rounded-xl bg-amber-50 dark:bg-amber-950/20">
            <div className="text-lg font-black text-amber-700">99.9%</div>
            <div className="text-[10px] text-zinc-500 font-bold">Uptime SLA</div>
          </div>
        </div>
      </div>
    </div>
  );
}
