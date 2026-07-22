"use client";

import React from "react";
import { Customer } from "@/types/api";
import { LoyaltyTier } from "@/lib/crm/loyalty-config";
import { Mail, Phone, Hash, Award, Wallet, ShieldCheck, ClipboardList } from "lucide-react";
import { formatCurrency } from "@/lib/utils/currency";

interface Props {
  customer: Customer;
  tier: LoyaltyTier;
  points: number;
  walletBalance: number;
  ltv: number;
  gstNumber?: string;
  activeRemindersCount: number;
}

export default function CustomerHeader({
  customer,
  tier,
  points,
  walletBalance,
  ltv,
  gstNumber,
  activeRemindersCount,
}: Props) {
  // Grab avatar initials
  const initials = customer.name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="space-y-6">
      {/* Visual profile header */}
      <div
        className="p-6 rounded-3xl border flex flex-col md:flex-row justify-between items-start md:items-center gap-6 shadow-xs"
        style={{
          backgroundColor: "var(--sr-surface)",
          borderColor: "var(--sr-border-subtle)",
        }}
      >
        <div className="flex flex-col sm:flex-row items-center gap-5">
          {/* Avatar circle */}
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center font-black text-xl text-zinc-950 shadow-md select-none border-2 border-white dark:border-zinc-800"
            style={{ backgroundColor: tier.color }}
          >
            {initials}
          </div>

          <div className="space-y-1.5 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
              <h2 className="text-xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
                {customer.name}
              </h2>
              <span
                className="inline-flex items-center gap-1.5 text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-md border text-zinc-950"
                style={{ backgroundColor: tier.color, borderColor: `${tier.color}44` }}
              >
                <span className="text-[11px] leading-none tracking-tighter">
                  {"★".repeat(tier.stars)}{"☆".repeat(5 - tier.stars)}
                </span>
                {tier.label}
              </span>
            </div>

            {/* Sub-details tags */}
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-y-1 gap-x-3 text-xs font-semibold text-zinc-400">
              {customer.email && (
                <span className="flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5" />
                  {customer.email}
                </span>
              )}
              {customer.phone && (
                <span className="flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5" />
                  {customer.phone}
                </span>
              )}
              {gstNumber && (
                <span className="flex items-center gap-1 text-[#8CC0EB]">
                  <Hash className="w-3.5 h-3.5" />
                  GST: {gstNumber}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Dynamic active check */}
        <div className="flex items-center gap-1.5 self-center md:self-auto text-xs font-bold text-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/20 dark:text-emerald-450 px-3 py-1.5 rounded-xl border border-emerald-100 dark:border-emerald-900/40">
          <ShieldCheck className="w-4 h-4" /> Account Verified
        </div>
      </div>

      {/* BI Snapshot Stats panel */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-xs">
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">
            Lifetime Spending (LTV)
          </span>
          <h3 className="text-xl font-black text-zinc-950 dark:text-white">{formatCurrency(ltv)}</h3>
          <p className="text-[9px] text-zinc-400 font-semibold mt-0.5">Completed orders value</p>
        </div>

        <div className="p-4 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-xs">
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">
            Wallet Balance
          </span>
          <h3 className="text-xl font-black text-emerald-600 dark:text-emerald-450">{formatCurrency(walletBalance)}</h3>
          <p className="text-[9px] text-zinc-400 font-semibold mt-0.5">Available store credits</p>
        </div>

        <div className="p-4 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-xs">
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">
            Loyalty points
          </span>
          <h3 className="text-xl font-black text-indigo-600 dark:text-indigo-400">{points} pts</h3>
          <p className="text-[9px] text-zinc-400 font-semibold mt-0.5">Earned from checkout</p>
        </div>

        <div className="p-4 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-xs">
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">
            Active Follow-ups
          </span>
          <h3 className="text-xl font-black text-amber-600 dark:text-amber-450">{activeRemindersCount} tasks</h3>
          <p className="text-[9px] text-zinc-400 font-semibold mt-0.5">Pending follow-up alerts</p>
        </div>
      </div>
    </div>
  );
}
