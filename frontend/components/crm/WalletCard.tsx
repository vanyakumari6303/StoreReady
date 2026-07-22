"use client";

import React from "react";
import type { WalletTransaction } from "@/lib/crm/types";

interface Props {
  balance: number;
  transactions: WalletTransaction[];
}

export default function WalletCard({ balance, transactions }: Props) {
  return (
    <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4 font-sans shadow-lg">
      <div>
        <span className="text-xs text-zinc-400 font-semibold uppercase tracking-wider block">Wallet Balance</span>
        <h4 className="text-2xl font-black text-indigo-650 dark:text-indigo-400 mt-1">₹{balance.toLocaleString()}</h4>
      </div>

      <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800">
        <h5 className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider mb-2">Ledger Logs</h5>
        <div className="space-y-2 max-h-40 overflow-y-auto">
          {transactions.length === 0 ? (
            <div className="text-xs text-zinc-400 italic">No wallet transactions recorded.</div>
          ) : (
            transactions.map((t) => (
              <div key={t.id} className="flex items-center justify-between text-xs py-1 border-b border-zinc-50 dark:border-zinc-850 last:border-0">
                <div>
                  <div className="font-semibold text-zinc-700 dark:text-zinc-300">{t.reason}</div>
                  <div className="text-[10px] text-zinc-400">{new Date(t.date).toLocaleDateString()}</div>
                </div>
                <span className={`font-bold ${t.type === "debit" ? "text-red-500" : "text-emerald-600"}`}>
                  {t.type === "debit" ? "-" : "+"}₹{t.amount}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
