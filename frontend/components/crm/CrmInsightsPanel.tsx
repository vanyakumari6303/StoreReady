"use client";

import React, { useMemo } from "react";
import { generateCrmInsights } from "@/lib/crm/crm-calculations";
import { SalesOrder, Customer } from "@/types/api";
import { Sparkles, Lightbulb, TrendingUp, Info } from "lucide-react";

interface Props {
  orders: SalesOrder[];
  customers: Customer[];
}

export default function CrmInsightsPanel({ orders, customers }: Props) {
  const insights = useMemo(() => {
    return generateCrmInsights(orders, customers);
  }, [orders, customers]);

  return (
    <div
      className="p-5 rounded-2xl border space-y-4 shadow-sm"
      style={{
        backgroundColor: "var(--sr-surface)",
        borderColor: "var(--sr-border-subtle)",
      }}
    >
      {/* Heading toolbar */}
      <div className="flex items-center gap-2 border-b border-zinc-150 dark:border-zinc-800 pb-2.5">
        <Sparkles className="w-5 h-5 text-indigo-500 animate-pulse" />
        <div>
          <h4 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-wider">
            Smart CRM Insights
          </h4>
          <p className="text-[10px] text-zinc-450 font-bold">
            Real-time recommendations and segmentation behaviors calculated from checkouts.
          </p>
        </div>
      </div>

      {/* Insights Stream */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {insights.map((insight, idx) => {
          let badgeIcon = <Lightbulb className="w-4 h-4 text-indigo-500" />;
          let cardBg = "bg-indigo-50/20 border-indigo-100 dark:bg-indigo-950/10 dark:border-indigo-900/40";

          if (idx === 1) {
            badgeIcon = <TrendingUp className="w-4 h-4 text-emerald-500" />;
            cardBg = "bg-emerald-50/20 border-emerald-100 dark:bg-emerald-950/10 dark:border-emerald-900/40";
          } else if (idx === 2) {
            badgeIcon = <Info className="w-4 h-4 text-[#8CC0EB]" />;
            cardBg = "bg-[#8CC0EB]/10 border-[#8CC0EB]/20 dark:bg-[#8CC0EB]/5 dark:border-[#8CC0EB]/20";
          }

          return (
            <div
              key={idx}
              className={`p-4 rounded-xl border flex gap-3 items-start transition-all hover:scale-[1.01] ${cardBg}`}
            >
              <span className="p-1.5 rounded-lg bg-white dark:bg-zinc-900 shadow-sm flex-shrink-0">
                {badgeIcon}
              </span>
              <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 leading-relaxed">
                {insight}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
