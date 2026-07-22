"use client";

import React, { useState } from "react";

interface Props {
  onGenerate: (config: any) => void;
}

export default function ReportBuilder({ onGenerate }: Props) {
  const [metric, setMetric] = useState("revenue");

  function handleBuild() {
    onGenerate({ metric });
  }

  return (
    <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4 font-sans">
      <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-150 pb-2">Custom Report Query Builder</h3>
      <div className="space-y-3 text-xs">
        <label className="text-zinc-500 block font-semibold">Select Analysis Metric KPI</label>
        <select
          value={metric}
          onChange={(e) => setMetric(e.target.value)}
          className="w-full px-3 py-2 border border-zinc-200 rounded-lg"
        >
          <option value="revenue">Gross Sales revenue</option>
          <option value="cogs">Cost of Goods Sold (COGS)</option>
          <option value="margin">Gross Margin Ratio</option>
        </select>
        <button
          onClick={handleBuild}
          className="w-full py-2 bg-indigo-650 text-white rounded-xl text-xs font-semibold"
        >
          Compile Custom Query
        </button>
      </div>
    </div>
  );
}
export { ReportBuilder as CustomQueryCompiler };
