"use client";

import React from "react";
import { Promotion } from "@/lib/promotions/types";
import { Copy, Ticket, Check } from "lucide-react";
import { useToast } from "../ui";

interface Props {
  promotion: Promotion;
}

export default function CouponCard({ promotion }: Props) {
  const { toast } = useToast();
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    if (!promotion.code) return;
    navigator.clipboard.writeText(promotion.code);
    setCopied(true);
    toast(`Coupon code "${promotion.code}" copied to clipboard!`, "success");
    setTimeout(() => setCopied(false), 2000);
  };

  const isExpired = promotion.status === "expired";

  return (
    <div
      className="relative overflow-hidden p-5 border rounded-2xl bg-gradient-to-br from-zinc-50 to-indigo-50/10 dark:from-zinc-900 dark:to-zinc-950 border-zinc-200 dark:border-zinc-800 shadow-sm flex flex-col justify-between space-y-4"
    >
      {/* Decorative dashed separator divider */}
      <div className="absolute top-1/2 left-0 right-0 border-t border-dashed border-zinc-200 dark:border-zinc-800/80 -translate-y-1/2 pointer-events-none" />

      {/* Top Section */}
      <div className="relative z-10 space-y-1">
        <div className="flex justify-between items-center">
          <span className="text-[9px] font-black uppercase text-indigo-600 dark:text-indigo-400 tracking-wider">
            🎫 Coupon offer
          </span>
          <span className="text-[9px] font-bold text-zinc-400">
            Priority {promotion.priority}
          </span>
        </div>
        <h3 className="text-sm font-extrabold text-zinc-900 dark:text-white truncate">
          {promotion.name}
        </h3>
        <p className="text-[10px] text-zinc-400 font-semibold mt-0.5">
          Min order value ₹{promotion.rules.minPurchaseAmount || 0}
        </p>
      </div>

      {/* Value Tag & Code Copy Row */}
      <div className="relative z-10 pt-4 flex items-center justify-between gap-4">
        <div>
          <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
            {promotion.type === "percentage"
              ? `${promotion.value}% OFF`
              : promotion.type === "flat"
              ? `₹${promotion.value} OFF`
              : `${promotion.value}x Points`}
          </span>
        </div>

        {promotion.code && (
          <button
            onClick={handleCopy}
            disabled={isExpired}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 text-[10px] font-black uppercase tracking-wider text-zinc-800 dark:text-zinc-200 disabled:opacity-50"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{promotion.code}</span>
          </button>
        )}
      </div>
    </div>
  );
}
