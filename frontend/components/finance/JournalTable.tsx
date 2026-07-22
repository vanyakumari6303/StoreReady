"use client";

import React from "react";
import type { JournalEntry } from "@/lib/finance/types";

interface Props {
  journals: JournalEntry[];
  onSelect?: (entry: JournalEntry) => void;
}

export default function JournalTable({ journals, onSelect }: Props) {
  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 font-sans">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-zinc-50 dark:bg-zinc-900/60 text-zinc-500 text-xs uppercase tracking-wider text-left border-b border-zinc-200 dark:border-zinc-800">
            <th className="px-4 py-3">Journal Ref</th>
            <th className="px-4 py-3">Module</th>
            <th className="px-4 py-3">Narration Details</th>
            <th className="px-4 py-3 text-right">Debit Balance</th>
            <th className="px-4 py-3 text-right">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {journals.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-4 py-10 text-center text-zinc-400">
                No double-entry journals posted in this period.
              </td>
            </tr>
          ) : (
            journals.map((j) => {
              // Debits sum (positive amounts)
              const debitTotal = j.lines.filter((l) => l.amount > 0).reduce((s, l) => s + l.amount, 0);
              return (
                <tr key={j.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-850/30">
                  <td className="px-4 py-3 font-mono font-semibold text-indigo-650 dark:text-indigo-400">{j.id}</td>
                  <td className="px-4 py-3 text-xs uppercase font-bold text-zinc-500">{j.sourceModule}</td>
                  <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300">{j.narration}</td>
                  <td className="px-4 py-3 text-right font-bold text-zinc-900 dark:text-zinc-50">₹{debitTotal.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right">
                    <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-600">
                      {j.status}
                    </span>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
