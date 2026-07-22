"use client";

import React from "react";
import { X, Info, Activity, ShieldAlert, Award } from "lucide-react";
import { COST_MULTIPLIERS } from "@/lib/analytics";

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export default function AnalyticsInfoModal({ isOpen, onClose }: Props) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs">
      <div
        className="relative w-full max-w-lg rounded-2xl border bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-2xl animate-in fade-in zoom-in-95 duration-200 max-h-[85vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Info className="w-5 h-5" style={{ color: "var(--sr-primary)" }} />
            <h3 className="text-lg font-extrabold text-zinc-900 dark:text-white">
              Data Quality & Assumptions
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-350 hover:bg-zinc-50 dark:hover:bg-zinc-850 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 text-xs font-semibold text-zinc-650 dark:text-zinc-350 leading-relaxed">
          {/* Section 1: Estimated Margins */}
          <div className="space-y-2">
            <h4 className="text-zinc-900 dark:text-white font-black text-sm flex items-center gap-1.5">
              <Award className="w-4 h-4 text-emerald-500" />
              1. Profit & Category Margins
            </h4>
            <p>
              Since product purchase costs are not stored in the database, cost of goods sold is estimated using category cost factors:
            </p>
            <div className="grid grid-cols-2 gap-2 p-3 bg-zinc-50 dark:bg-zinc-950/20 rounded-xl border border-zinc-100 dark:border-zinc-850">
              <div>Grocery Cost: <b>80%</b> (20% Margin)</div>
              <div>Electronics Cost: <b>88%</b> (12% Margin)</div>
              <div>Fashion Cost: <b>55%</b> (45% Margin)</div>
              <div>Pharmacy Cost: <b>75%</b> (25% Margin)</div>
              <div>Furniture Cost: <b>60%</b> (40% Margin)</div>
              <div>Restaurant Cost: <b>45%</b> (55% Margin)</div>
              <div className="col-span-2 border-t border-zinc-150 dark:border-zinc-800 pt-1.5 mt-1">
                Default / Uncategorized Cost: <b>70%</b> (30% Margin)
              </div>
            </div>
          </div>

          {/* Section 2: Health formula */}
          <div className="space-y-2">
            <h4 className="text-zinc-900 dark:text-white font-black text-sm flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-sky-500" />
              2. Business Health Score (0 - 100)
            </h4>
            <p>
              Calculated using a weighted index derived from live store metrics:
            </p>
            <ul className="list-disc pl-4 space-y-1">
              <li><b>Revenue Growth (30% weight)</b>: Sales growth comparison of the last 30 days vs preceding 30 days.</li>
              <li><b>Repeat Customer Rate (20% weight)</b>: Count of customer accounts with multiple transactions.</li>
              <li><b>Inventory Turnover Rate (20% weight)</b>: Sales speed vs active quantities in stock.</li>
              <li><b>Order Completion Rate (20% weight)</b>: Processing completion vs cancelled and refunded states.</li>
              <li><b>Cancellation Ratio Penalty (10% weight)</b>: Limits cancellations to safeguard service health.</li>
            </ul>
          </div>

          {/* Section 3: Forecast disclaimer */}
          <div className="space-y-2">
            <h4 className="text-zinc-900 dark:text-white font-black text-sm flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-amber-500" />
              3. Forecast Estimates & Limitations
            </h4>
            <p>
              Linear least-squares regression is applied client-side over the last 30 days of completed transactions to compile trend slopes.
            </p>
            <div className="p-3 bg-amber-50/50 dark:bg-amber-950/10 border border-amber-200 dark:border-amber-900/40 rounded-xl text-amber-800 dark:text-amber-300 font-bold">
              <b>Disclaimer</b>: Forecasts are heuristic estimates based on historical trends and should be used for planning purposes only. They are not financial predictions.
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-zinc-100 dark:border-zinc-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl border bg-zinc-950 dark:bg-zinc-800 text-white font-bold hover:bg-zinc-900 transition-colors"
          >
            Acknowledge
          </button>
        </div>
      </div>
    </div>
  );
}
