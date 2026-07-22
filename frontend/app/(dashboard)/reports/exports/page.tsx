"use client";

import React, { useState } from "react";
import { PageHeader } from "@/components/ui";
import ExportDialog from "@/components/reporting/ExportDialog";

export default function ExportsPage() {
  const [showExport, setShowExport] = useState(false);

  const mockExportRecords = [
    { Date: "2026-07-01", GrossRevenue: 12000, Profit: 3400 },
    { Date: "2026-07-02", GrossRevenue: 14500, Profit: 4100 },
  ];

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="BI Export Management" subtitle="Generate CSV and Excel summaries" />
      <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex justify-between items-center text-xs">
        <span className="text-zinc-550">Ready to export gross metrics totals:</span>
        <button
          onClick={() => setShowExport(true)}
          className="px-3.5 py-2 bg-indigo-650 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700"
        >
          Open Exporter Tool
        </button>
      </div>

      {showExport && (
        <ExportDialog data={mockExportRecords} onClose={() => setShowExport(false)} />
      )}
    </div>
  );
}
