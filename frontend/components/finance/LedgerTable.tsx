"use client";

import React from "react";
import type { LedgerEntry } from "@/lib/finance/types";

interface Props {
  entries: LedgerEntry[];
}

export default function LedgerTable({ entries }: Props) {
  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 font-sans">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-zinc-50 dark:bg-zinc-900/60 text-zinc-500 text-xs uppercase tracking-wider text-left border-b border-zinc-200 dark:border-zinc-800">
            <th className="px-4 py-3">Entry Ref</th>
            <th className="px-4 py-3">Journal Ref</th>
            <th className="px-4 py-3 text-right">Debit (Dr)</th>
            <th className="px-4 py-3 text-right">Credit (Cr)</th>
            <th className="px-4 py-3 text-right">Running Balance</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {entries.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-4 py-10 text-center text-zinc-400">
                No ledger transactions posted for this account code.
              </td>
            </tr>
          ) : (
            entries.map((e) => (
              <tr key={e.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-850/30">
                <td className="px-4 py-3 font-mono font-semibold text-zinc-700 dark:text-zinc-300">{e.id}</td>
                <td className="px-4 py-3 font-mono text-zinc-500">{e.journalId}</td>
                <td className="px-4 py-3 text-right text-emerald-600 font-semibold">{e.debit > 0 ? `₹${e.debit.toLocaleString()}` : "—"}</td>
                <td className="px-4 py-3 text-right text-red-500 font-semibold">{e.credit > 0 ? `₹${e.credit.toLocaleString()}` : "—"}</td>
                <td className="px-4 py-3 text-right font-black text-zinc-900 dark:text-zinc-50">₹{e.balanceAfter.toLocaleString()}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
