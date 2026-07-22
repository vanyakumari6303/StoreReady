"use client";

import React from "react";
import type { CustomerCLV } from "@/lib/crm/types";

interface Props {
  profiles: { points: number; walletBalance: number; level: string }[];
  clvs: CustomerCLV[];
}

export default function CustomerAnalytics({ profiles, clvs }: Props) {
  const totalLtv = clvs.reduce((sum, c) => sum + c.totalRevenue, 0);
  const averageLtv = clvs.length > 0 ? totalLtv / clvs.length : 0;
  const totalPoints = profiles.reduce((sum, p) => sum + p.points, 0);
  const totalWalletCredits = profiles.reduce((sum, p) => sum + p.walletBalance, 0);

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 font-sans">
      <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <span className="text-xs text-zinc-400 font-semibold block uppercase tracking-wider">Total LTV Revenue</span>
        <h4 className="text-xl font-black text-indigo-650 dark:text-indigo-400 mt-2">₹{totalLtv.toLocaleString()}</h4>
      </div>

      <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <span className="text-xs text-zinc-400 font-semibold block uppercase tracking-wider">Average LTV per Member</span>
        <h4 className="text-xl font-black text-zinc-800 dark:text-zinc-50 mt-2">₹{Math.round(averageLtv).toLocaleString()}</h4>
      </div>

      <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <span className="text-xs text-zinc-400 font-semibold block uppercase tracking-wider">Total Reward Points Gained</span>
        <h4 className="text-xl font-black text-amber-600 mt-2">{totalPoints} PTS</h4>
      </div>

      <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <span className="text-xs text-zinc-400 font-semibold block uppercase tracking-wider">Total Wallet Credits Outstanding</span>
        <h4 className="text-xl font-black text-emerald-650 mt-2">₹{totalWalletCredits.toLocaleString()}</h4>
      </div>
    </div>
  );
}
