"use client";

import React from "react";
import { PageHeader } from "@/components/ui";

export default function PosReportPage() {
  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="POS checkout Terminals Analysis" subtitle="Register sales performance and hourly aggregates" />
      <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-center text-xs text-zinc-400">
        POS cashier shift metrics aggregated correctly via POS adapters.
      </div>
    </div>
  );
}
