"use client";

import React, { useMemo, useState, useEffect } from "react";
import { calculateCustomerHealth } from "@/lib/crm/crm-calculations";
import { SalesOrder } from "@/types/api";
import { Heart, Activity, AlertTriangle, ShieldCheck } from "lucide-react";

interface Props {
  customerId: string;
  orders: SalesOrder[];
}

export default function CustomerHealthScore({ customerId, orders }: Props) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  const score = useMemo(() => {
    return calculateCustomerHealth(customerId, orders);
  }, [customerId, orders]);

  const customerOrders = orders.filter((o) => o.customer_id === customerId);
  const completed = customerOrders.filter((o) => ["completed", "delivered"].includes(o.status.toLowerCase()));
  const refunds = customerOrders.filter((o) => o.status.toLowerCase() === "refunded").length;

  // Re-run recency calculations for breakdown labels
  const sortedDates = completed
    .map((o) => new Date(o.created_at).getTime())
    .sort((a, b) => b - a);
  const lastTime = sortedDates[0] || 0;
  const daysSince = lastTime > 0 ? Math.round((now - lastTime) / (24 * 60 * 60 * 1000)) : null;

  // Determine colors based on limits
  let scoreColor = "text-emerald-500 border-emerald-100 dark:border-emerald-950 bg-emerald-50/20";
  let feedback = "Excellent active relationship. Loyal shopper with low return rates.";
  let badgeColor = "bg-emerald-500";

  if (score < 50) {
    scoreColor = "text-rose-500 border-rose-100 dark:border-rose-950 bg-rose-50/20";
    feedback = "High churn risk. Low purchase frequency or significant refund records.";
    badgeColor = "bg-rose-500";
  } else if (score < 80) {
    scoreColor = "text-amber-500 border-amber-100 dark:border-amber-950 bg-amber-50/20";
    feedback = "Moderate customer status. Average recency counts; needs target promotions.";
    badgeColor = "bg-amber-500";
  }

  return (
    <div className="p-6 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-xs space-y-6">
      {/* Heading */}
      <div className="flex justify-between items-start">
        <div className="space-y-1">
          <span className="text-[10px] font-black text-zinc-400 uppercase tracking-wider block">
            CRM AI Intelligence
          </span>
          <h4 className="text-base font-extrabold text-zinc-900 dark:text-white flex items-center gap-1.5">
            <Heart className="w-4.5 h-4.5 text-rose-500 fill-current" /> Customer Health Profile
          </h4>
        </div>
      </div>

      {/* Circle Gauge & Feedback */}
      <div className="flex items-center gap-5">
        <div
          className={`w-20 h-20 rounded-full border-4 flex flex-col items-center justify-center font-black text-2xl transition-all duration-300 shadow-inner ${scoreColor}`}
        >
          <span>{score}</span>
          <span className="text-[9px] font-black uppercase text-zinc-400 tracking-wider">/100</span>
        </div>

        <div className="flex-1 space-y-1.5">
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider text-white ${badgeColor}`}>
            Health Score
          </span>
          <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-350 leading-relaxed">
            {feedback}
          </p>
        </div>
      </div>

      {/* Score Breakdown Parameters */}
      <div className="border-t border-zinc-100 dark:border-zinc-800 pt-4 space-y-3.5 text-xs font-semibold">
        <p className="text-[10px] font-black text-zinc-400 uppercase tracking-wider">
          Relationship Diagnostic Checks
        </p>

        <div className="grid grid-cols-2 gap-4">
          <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950/20 border border-zinc-150 dark:border-zinc-800 space-y-0.5">
            <span className="text-[9px] font-black text-zinc-400 uppercase tracking-wider block">
              Recency
            </span>
            <span className="font-extrabold text-zinc-850 dark:text-zinc-200">
              {daysSince !== null ? `${daysSince} days since purchase` : "No purchases logged"}
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950/20 border border-zinc-150 dark:border-zinc-800 space-y-0.5">
            <span className="text-[9px] font-black text-zinc-400 uppercase tracking-wider block">
              Frequency
            </span>
            <span className="font-extrabold text-zinc-850 dark:text-zinc-200">
              {completed.length} orders completed
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950/20 border border-zinc-150 dark:border-zinc-800 space-y-0.5">
            <span className="text-[9px] font-black text-zinc-400 uppercase tracking-wider block">
              Return Penalties
            </span>
            <span className="font-extrabold text-zinc-850 dark:text-zinc-200">
              {refunds} order refunds
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950/20 border border-zinc-150 dark:border-zinc-800 space-y-0.5">
            <span className="text-[9px] font-black text-zinc-400 uppercase tracking-wider block">
              Engagement Tiers
            </span>
            <span className="font-extrabold text-zinc-850 dark:text-zinc-200">
              Active local overrides
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
