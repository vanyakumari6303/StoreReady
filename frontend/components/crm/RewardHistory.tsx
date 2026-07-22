"use client";

import React from "react";
import type { WalletTransaction } from "@/lib/crm/types";

interface Props {
  transactions: WalletTransaction[];
}

export default function RewardHistory({ transactions }: Props) {
  const credits = transactions.filter((t) => t.type === "credit" || t.type === "cashback");

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden font-sans">
      <div className="px-5 py-4 border-b border-zinc-100 dark:border-zinc-800">
        <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Points Rewards Ledger</h3>
      </div>
      <div className="divide-y divide-zinc-100 dark:divide-zinc-800 max-h-80 overflow-y-auto">
        {credits.length === 0 ? (
          <div className="p-5 text-center text-xs text-zinc-400">No reward points operations recorded.</div>
        ) : (
          credits.map((c) => (
            <div key={c.id} className="p-4 flex items-center justify-between hover:bg-zinc-50/50">
              <div>
                <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 block">{c.reason}</span>
                <span className="text-[10px] text-zinc-400 block mt-0.5">{new Date(c.date).toLocaleString()}</span>
              </div>
              <span className="text-xs font-bold text-emerald-600">+{c.amount} PTS</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
