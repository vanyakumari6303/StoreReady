"use client";

import React from "react";

interface Props {
  config: { metric: string } | null;
}

export default function ReportPreview({ config }: Props) {
  if (!config) {
    return (
      <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-center text-xs text-zinc-450 italic">
        Configure and compile a query on the left panel to preview reports data.
      </div>
    );
  }

  return (
    <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-3 font-sans">
      <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-150 pb-2">Compiled Query Preview</h3>
      <div className="bg-zinc-50 dark:bg-zinc-850/40 p-4 rounded-xl text-xs font-mono">
        <div>Query Metric: <strong className="text-zinc-850 dark:text-zinc-100">{config.metric.toUpperCase()}</strong></div>
        <div className="mt-2 text-emerald-650">Calculated value for period: ₹120,000 (Confidence 100%)</div>
      </div>
    </div>
  );
}
export { ReportPreview as QueryResultView };
