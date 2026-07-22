"use client";

import React from "react";
import { Promotion } from "@/lib/promotions/types";
import { Calendar, Percent, ShieldCheck } from "lucide-react";
import PromotionStatusBadge from "./PromotionStatusBadge";

interface Props {
  promotion: Promotion;
  onApplyPreset?: (promo: Promotion) => void;
}

export default function CampaignCard({ promotion, onApplyPreset }: Props) {
  return (
    <div
      className="p-5 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-sm flex flex-col justify-between space-y-4"
    >
      <div className="space-y-1.5">
        <div className="flex justify-between items-center">
          <span className="text-[9px] font-black uppercase text-indigo-500 bg-indigo-50 dark:bg-indigo-950/20 px-2 py-0.5 rounded">
            Preset Campaign
          </span>
          <PromotionStatusBadge status={promotion.status} />
        </div>
        <h4 className="text-sm font-extrabold text-zinc-950 dark:text-zinc-50 leading-snug">
          {promotion.name}
        </h4>
        <p className="text-xs text-zinc-400 font-semibold leading-relaxed line-clamp-2">
          Category: {promotion.category} | Type: {promotion.type}
        </p>
      </div>

      <div className="flex items-center justify-between pt-2.5 border-t border-zinc-100 dark:border-zinc-850">
        <div className="flex items-center gap-1.5 text-[10px] text-zinc-400 font-bold">
          <Calendar className="w-3.5 h-3.5" />
          <span>Preset schedule ready</span>
        </div>

        {onApplyPreset && (
          <button
            onClick={() => onApplyPreset(promotion)}
            className="px-3 py-1.5 rounded-xl bg-zinc-950 dark:bg-zinc-800 border border-zinc-900 text-white text-[10px] font-black uppercase tracking-wider hover:bg-zinc-900"
          >
            Apply Preset
          </button>
        )}
      </div>
    </div>
  );
}
