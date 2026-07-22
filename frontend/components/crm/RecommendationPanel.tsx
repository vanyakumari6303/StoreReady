"use client";

import React from "react";
import type { ProductRecommendation } from "@/lib/crm/types";

interface Props {
  recommendations: ProductRecommendation[];
}

export default function RecommendationPanel({ recommendations }: Props) {
  return (
    <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4 font-sans">
      <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-100 dark:border-zinc-800 pb-2">
        Next Best Offers Recommendations
      </h3>

      <div className="space-y-3">
        {recommendations.length === 0 ? (
          <div className="text-xs text-zinc-400 italic">No recommendations calculated.</div>
        ) : (
          recommendations.map((r) => (
            <div
              key={r.productId}
              className="p-4 rounded-xl border border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-850/20 flex justify-between items-start"
            >
              <div>
                <span className="text-[9px] px-2 py-0.5 rounded-full bg-indigo-55 bg-indigo-50 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 font-bold uppercase tracking-wider">
                  {r.recommendationType.replace(/_/g, " ")}
                </span>
                <h4 className="text-sm font-extrabold text-zinc-800 dark:text-zinc-100 mt-2">{r.productName}</h4>
                <p className="text-xs text-zinc-500 mt-1">{r.reason}</p>
              </div>
              {r.discountPercentage && (
                <span className="text-xs font-black px-2 py-1 rounded bg-emerald-100 text-emerald-800">
                  {r.discountPercentage}% OFF
                </span>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
export { RecommendationPanel as RecommendationView };
