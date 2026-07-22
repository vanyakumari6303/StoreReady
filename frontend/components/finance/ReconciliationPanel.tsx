"use client";

import React, { useState } from "react";
import { reconciliationEngine } from "@/lib/finance/engine/reconciliation";

interface Props {
  onReconcile: (matchesCount: number) => void;
}

export default function ReconciliationPanel({ onReconcile }: Props) {
  const [statementAmt, setStatementAmt] = useState(1200);
  const [ledgerAmt, setLedgerAmt] = useState(1200);
  const [reportResult, setReportResult] = useState<any>(null);

  function handleReconciliationRun() {
    const result = reconciliationEngine.matchTransaction(
      ledgerAmt,
      statementAmt,
      new Date().toISOString(),
      new Date().toISOString()
    );
    setReportResult(result);
    if (result.matched) {
      onReconcile(1);
    }
  }

  return (
    <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4 font-sans">
      <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-100 dark:border-zinc-800 pb-2">
        Bank Statement Reconciliation Matching
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div className="space-y-1">
          <label className="text-zinc-500 font-semibold block">Statement Transaction Amount (₹)</label>
          <input
            type="number"
            value={statementAmt}
            onChange={(e) => setStatementAmt(parseFloat(e.target.value) || 0)}
            className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800"
          />
        </div>
        <div className="space-y-1">
          <label className="text-zinc-500 font-semibold block">Internal Ledger Amount (₹)</label>
          <input
            type="number"
            value={ledgerAmt}
            onChange={(e) => setLedgerAmt(parseFloat(e.target.value) || 0)}
            className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800"
          />
        </div>
      </div>

      <button
        onClick={handleReconciliationRun}
        className="px-4 py-2 bg-indigo-650 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700"
      >
        Verify Matching score
      </button>

      {reportResult && (
        <div className={`p-4 rounded-xl border text-xs flex justify-between items-center ${
          reportResult.matched
            ? "border-emerald-150 bg-emerald-50/50 dark:bg-emerald-950/15 text-emerald-700 dark:text-emerald-400"
            : "border-red-150 bg-red-50/50 dark:bg-red-950/15 text-red-650"
        }`}>
          <span>Reconciliation Status: <strong>{reportResult.matched ? "MATCHED" : "MISMATCH"}</strong></span>
          <span>Confidence Score: <strong>{reportResult.score}%</strong></span>
        </div>
      )}
    </div>
  );
}
export { ReconciliationPanel as BankReconciliationView };
