"use client";

import React from "react";
import { Promotion } from "@/lib/promotions/types";
import PromotionStatusBadge from "./PromotionStatusBadge";
import { Activity, Clock, ShieldCheck, Ticket } from "lucide-react";

interface Props {
  promotion: Promotion;
  onToggleStatus?: (id: string) => void;
}

export default function PromotionCard({ promotion, onToggleStatus }: Props) {
  const getProgressPercent = () => {
    if (!promotion.limits.globalUsageLimit) return 0;
    return Math.min(
      100,
      Math.round((promotion.timesRedeemed / promotion.limits.globalUsageLimit) * 100)
    );
  };

  const isExpired = promotion.status === "expired";

  return (
    <div
      className="p-5 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-sm flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow"
    >
      {/* Header Info */}
      <div className="flex justify-between items-start">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-black uppercase bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 px-2 py-0.5 rounded">
              {promotion.category}
            </span>
            <span className="text-[9px] text-zinc-400 font-mono">Priority {promotion.priority}</span>
          </div>
          <h3 className="text-sm font-extrabold text-zinc-900 dark:text-white leading-tight">
            {promotion.name}
          </h3>
        </div>
        <PromotionStatusBadge status={promotion.status} />
      </div>

      {/* Discount Tag */}
      <div className="flex items-baseline gap-1 pt-1.5 border-t border-zinc-100 dark:border-zinc-800/80">
        <span className="text-xl font-black text-indigo-600 dark:text-indigo-400">
          {promotion.type === "percentage"
            ? `${promotion.value}% OFF`
            : promotion.type === "flat"
            ? `₹${promotion.value} OFF`
            : promotion.type === "buy_x_get_y"
            ? "BOGO"
            : promotion.type === "free_shipping"
            ? "FREE SHIPPING"
            : `+₹${promotion.value}`}
        </span>
        <span className="text-[10px] text-zinc-400 font-semibold uppercase tracking-wider">
          applied to {promotion.scope}
        </span>
      </div>

      {/* Progress limits */}
      {promotion.limits.globalUsageLimit !== undefined && (
        <div className="space-y-1">
          <div className="flex justify-between text-[9px] font-bold text-zinc-500">
            <span>Redeemed count</span>
            <span>
              {promotion.timesRedeemed} / {promotion.limits.globalUsageLimit} ({getProgressPercent()}%)
            </span>
          </div>
          <div className="h-1.5 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-600 rounded-full transition-all duration-300"
              style={{ width: `${getProgressPercent()}%` }}
            />
          </div>
        </div>
      )}

      {/* Footer Meta */}
      <div className="flex items-center justify-between text-[10px] text-zinc-400 font-bold border-t border-zinc-100 dark:border-zinc-800/60 pt-3">
        <div className="flex items-center gap-1">
          <Clock className="w-3.5 h-3.5" />
          <span>Ends {new Date(promotion.schedule.endDate).toLocaleDateString()}</span>
        </div>
        {promotion.isCoupon && promotion.code && (
          <div className="flex items-center gap-1 font-mono bg-zinc-50 dark:bg-zinc-950 px-2 py-0.5 rounded text-zinc-700 dark:text-zinc-300">
            <Ticket className="w-3 h-3 text-indigo-500" />
            <span>{promotion.code}</span>
          </div>
        )}
      </div>
    </div>
  );
}
