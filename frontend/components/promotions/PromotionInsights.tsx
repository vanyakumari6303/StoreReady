"use client";

import React from "react";
import { Sparkles, Info, Lightbulb } from "lucide-react";

interface Props {
  insights: string[];
}

export default function PromotionInsights({ insights }: Props) {
  return (
    <div
      className="p-5 border rounded-2xl bg-gradient-to-br from-indigo-50/20 to-purple-50/15 dark:from-zinc-900/60 dark:to-zinc-950/20 border-indigo-100 dark:border-indigo-900/50 shadow-xs space-y-3.5"
    >
      <div>
        <h4 className="text-xs font-black uppercase text-indigo-700 dark:text-indigo-400 tracking-wider flex items-center gap-1.5">
          <Sparkles className="w-4 h-4" /> Automated Store Insights
        </h4>
        <p className="text-[10px] text-zinc-400 font-semibold mt-0.5">
          Client-side heuristics analytics for promotions performance tuning
        </p>
      </div>

      <div className="space-y-2">
        {insights.length > 0 ? (
          insights.map((insight, idx) => (
            <div key={idx} className="flex items-start gap-2 text-xs text-zinc-700 dark:text-zinc-350 leading-relaxed font-semibold">
              <Lightbulb className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
              <span>{insight}</span>
            </div>
          ))
        ) : (
          <div className="flex items-center gap-1.5 text-xs text-zinc-400">
            <Info className="w-4 h-4" />
            <span>Accumulating transaction records to generate suggestions.</span>
          </div>
        )}
      </div>
    </div>
  );
}
