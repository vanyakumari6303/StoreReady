"use client";

import React from "react";
import type { CustomerCLV } from "@/lib/crm/types";

interface Props {
  points: number;
  clv: CustomerCLV;
}

export default function LoyaltyCard({ points, clv }: Props) {
  // Determine next milestones points progress bar
  const currentPoints = points;
  let nextMilestone = 200;
  let label = "Silver";
  if (currentPoints >= 1000) {
    nextMilestone = 2500;
    label = "Diamond";
  } else if (currentPoints >= 500) {
    nextMilestone = 1000;
    label = "Platinum";
  } else if (currentPoints >= 200) {
    nextMilestone = 500;
    label = "Gold";
  }

  const pct = Math.min(100, Math.round((currentPoints / nextMilestone) * 100));

  return (
    <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4 font-sans shadow-lg">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-xs text-zinc-400 font-semibold uppercase tracking-wider block">Loyalty Points</span>
          <h4 className="text-2xl font-black text-amber-600 mt-1">{points} PTS</h4>
        </div>
        <span className="text-2xl">🏆</span>
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between text-xs font-semibold">
          <span className="text-zinc-500">Progress to {label}</span>
          <span className="text-zinc-700 dark:text-zinc-300">{currentPoints} / {nextMilestone} PTS</span>
        </div>
        <div className="w-full bg-zinc-100 dark:bg-zinc-800 h-2 rounded-full overflow-hidden">
          <div className="bg-amber-500 h-full rounded-full transition-all duration-300" style={{ width: `${pct}%` }} />
        </div>
      </div>
    </div>
  );
}
