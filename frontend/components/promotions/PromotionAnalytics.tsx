"use client";

import React from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell } from "recharts";
import { PromotionAnalyticsResult } from "@/lib/promotions/types";
import { formatCurrency } from "@/lib/utils/currency";
import { StatCard, SectionCard } from "../ui";
import { TrendingUp, Ticket, RotateCcw } from "lucide-react";

interface Props {
  analytics: PromotionAnalyticsResult;
}

export default function PromotionAnalytics({ analytics }: Props) {
  const COLORS = ["#8884d8", "#82ca9d", "#ffc658", "#ff8042", "#0088fe"];

  return (
    <div className="space-y-6">
      {/* Top row stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <StatCard label="Active Campaigns" value={analytics.kpis.activeCount} sub="Evaluated live" />
        <StatCard label="Total Redemptions" value={analytics.kpis.totalRedemptions} sub="Usage checklist" color="var(--sr-primary)" />
        <StatCard label="Redemption Rate" value={`${analytics.kpis.redemptionRate}%`} sub="Success averages" />
        <StatCard label="Discounts Given" value={formatCurrency(analytics.kpis.totalDiscount)} sub="Discount expenses" color="var(--sr-error)" />
        <StatCard label="Influenced Sales" value={formatCurrency(analytics.kpis.influencedRevenue)} sub="Gross sales impact" color="var(--sr-success)" />
      </div>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Campaign performance */}
        <div className="p-5 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-sm space-y-4">
          <div>
            <h4 className="text-xs font-black uppercase text-zinc-900 dark:text-white tracking-wider flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-indigo-500" /> Campaign Cost vs Yield
            </h4>
            <p className="text-[10px] text-zinc-450 font-semibold mt-0.5">Influenced revenue vs discount expenses</p>
          </div>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={analytics.charts.campaignPerformance} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
              <XAxis dataKey="name" tick={{ fontSize: 9, fontWeight: 700 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 9, fontWeight: 700 }} axisLine={false} tickLine={false} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 9, fontWeight: 700 }} />
              <Bar dataKey="revenue" fill="#82ca9d" name="Yield (₹)" radius={[3, 3, 0, 0]} />
              <Bar dataKey="discount" fill="#ff8042" name="Discount Cost (₹)" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Coupon Usage Pie */}
        <div className="p-5 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-sm space-y-4">
          <div>
            <h4 className="text-xs font-black uppercase text-zinc-900 dark:text-white tracking-wider flex items-center gap-1.5">
              <Ticket className="w-4 h-4 text-indigo-500" /> Coupon Redemption Shares
            </h4>
            <p className="text-[10px] text-zinc-450 font-semibold mt-0.5">Redemption counts by coupon codes</p>
          </div>
          {analytics.charts.couponUsage.length > 0 ? (
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie
                  data={analytics.charts.couponUsage}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={30}
                  outerRadius={55}
                  label={{ fontSize: 9, fontWeight: 700 }}
                >
                  {analytics.charts.couponUsage.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-40 flex items-center justify-center text-zinc-400 text-xs">No coupon usages logged.</div>
          )}
        </div>
      </div>
    </div>
  );
}
