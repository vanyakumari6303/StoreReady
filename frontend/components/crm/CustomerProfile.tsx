"use client";

import React, { useState, useEffect } from "react";
import type { LoyaltyProfile, CustomerCLV, ProductRecommendation } from "@/lib/crm/types";
import CustomerCard from "./CustomerCard";
import WalletCard from "./WalletCard";
import LoyaltyCard from "./LoyaltyCard";
import RecommendationPanel from "./RecommendationPanel";

interface Props {
  profile: LoyaltyProfile;
  clv: CustomerCLV;
  recommendations: ProductRecommendation[];
}

export default function CustomerProfile({ profile, clv, recommendations }: Props) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 font-sans">
      {/* Cards Panel */}
      <div className="lg:col-span-4 space-y-4">
        <CustomerCard profile={profile} />
        <WalletCard balance={profile.walletBalance} transactions={profile.ledger} />
        <LoyaltyCard points={profile.points} clv={clv} />
      </div>

      {/* CLV Stats & Recommendations */}
      <div className="lg:col-span-8 space-y-6">
        <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4">
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-100 dark:border-zinc-800 pb-2">
            RFM Value calculations
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-850/40">
              <span className="text-[10px] text-zinc-400 font-semibold uppercase block">LTV Spend</span>
              <strong className="text-base text-zinc-850 dark:text-zinc-50 mt-1 block">₹{clv.totalRevenue.toLocaleString()}</strong>
            </div>
            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-850/40">
              <span className="text-[10px] text-zinc-400 font-semibold uppercase block">Order Count</span>
              <strong className="text-base text-zinc-850 dark:text-zinc-50 mt-1 block">{clv.totalOrders} Orders</strong>
            </div>
            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-850/40">
              <span className="text-[10px] text-zinc-400 font-semibold uppercase block">AOV ticket</span>
              <strong className="text-base text-zinc-850 dark:text-zinc-50 mt-1 block">₹{Math.round(clv.averageOrderValue).toLocaleString()}</strong>
            </div>
            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-850/40">
              <span className="text-[10px] text-zinc-400 font-semibold uppercase block">Health Score</span>
              <strong className="text-base text-emerald-650 mt-1 block">{clv.healthScore} / 100</strong>
            </div>
          </div>
        </div>

        <RecommendationPanel recommendations={recommendations} />
      </div>
    </div>
  );
}
