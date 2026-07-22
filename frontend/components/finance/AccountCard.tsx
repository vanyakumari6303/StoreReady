"use client";

import React from "react";
import type { Account } from "@/lib/finance/types";
import { ACCOUNT_CATEGORIES } from "@/lib/finance/engine/constants";

interface Props {
  account: Account;
  onSelect?: () => void;
}

export default function AccountCard({ account, onSelect }: Props) {
  const cat = ACCOUNT_CATEGORIES[account.category];

  return (
    <div
      onClick={onSelect}
      className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:shadow-lg transition-all cursor-pointer font-sans space-y-3"
    >
      <div className="flex items-start justify-between">
        <div>
          <span className="text-[10px] font-mono font-extrabold text-zinc-400 bg-zinc-50 dark:bg-zinc-850 px-2 py-0.5 rounded">
            CODE: {account.accountCode}
          </span>
          <h4 className="text-sm font-black text-zinc-800 dark:text-zinc-100 mt-2 tracking-tight">
            {account.accountName}
          </h4>
        </div>
        <span
          className="w-2.5 h-2.5 rounded-full"
          style={{ backgroundColor: cat.color }}
          title={cat.label}
        />
      </div>

      <div className="flex items-baseline justify-between pt-1 border-t border-zinc-50 dark:border-zinc-850">
        <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">GL Balance</span>
        <strong className="text-base text-zinc-900 dark:text-zinc-50 font-black">
          ₹{account.balance.toLocaleString()}
        </strong>
      </div>
    </div>
  );
}
export { AccountCard as GlAccountView };
