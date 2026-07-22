"use client";

import React, { useState } from "react";
import { reportExporter } from "@/lib/reporting/engine/exports";

interface Props {
  data: any;
  onClose: () => void;
}

export default function ExportDialog({ data, onClose }: Props) {
  const [format, setFormat] = useState<"csv" | "excel">("csv");
  const [exportedText, setExportedText] = useState("");

  function handleTriggerExport() {
    if (format === "csv") {
      const csv = reportExporter.toCSV(data);
      setExportedText(csv);
    } else {
      const xls = reportExporter.toExcel(data);
      setExportedText(xls);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="export-title">
      <div className="w-full max-w-md bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-zinc-200 dark:border-zinc-700 overflow-hidden font-sans">
        <div className="px-6 py-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
          <h2 id="export-title" className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Export Data Snapshot</h2>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-zinc-100" aria-label="Close">✕</button>
        </div>

        <div className="px-6 py-5 space-y-4 text-sm">
          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="export_fmt"
                checked={format === "csv"}
                onChange={() => setFormat("csv")}
              />
              <span>Comma Separated (CSV)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="export_fmt"
                checked={format === "excel"}
                onChange={() => setFormat("excel")}
              />
              <span>Excel Text Block</span>
            </label>
          </div>

          <button
            onClick={handleTriggerExport}
            className="w-full py-2 bg-indigo-650 text-white rounded-xl text-xs font-semibold"
          >
            Generate Export Block
          </button>

          {exportedText && (
            <div className="p-3 bg-zinc-50 dark:bg-zinc-850/40 rounded-xl max-h-40 overflow-y-auto text-[10px] font-mono leading-relaxed whitespace-pre">
              {exportedText}
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-zinc-100 dark:border-zinc-800 flex justify-end">
          <button onClick={onClose} className="px-4 py-2 text-xs font-semibold rounded-xl bg-zinc-900 text-white dark:bg-zinc-800">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
export { ExportDialog as ReportExporterView };
