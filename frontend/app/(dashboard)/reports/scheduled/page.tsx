"use client";

import React from "react";
import { PageHeader } from "@/components/ui";

export default function ScheduledReportsPage() {
  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="Scheduled BI Subscriptions" subtitle="Configure automated email reports dispatch cycles" />
      <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-center text-xs text-zinc-400">
        Scheduled reports triggers enqueued. Future integration maps table details.
      </div>
    </div>
  );
}
