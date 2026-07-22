"use client";

import React, { useMemo } from "react";
import { Product, Customer, SalesOrder } from "@/types/api";
import {
  calculateRevenueMetrics,
  calculateBusinessHealth,
  generateQuickInsights,
  calculateProductMetrics,
  calculateCustomerMetrics,
  COMPLETED_STATUSES,
} from "@/lib/analytics";
import { formatCurrency } from "@/lib/utils/currency";
import { Sparkles, Activity, ShieldAlert, Award, Heart, CheckCircle } from "lucide-react";

interface Props {
  products: Product[];
  customers: Customer[];
  orders: SalesOrder[];
}

export default function ExecutiveSummary({ products, customers, orders }: Props) {
  // 1. Calculate relative metrics (Today, Yesterday, Week, Month)
  const stats = useMemo(() => {
    const completed = orders.filter((o) => COMPLETED_STATUSES.has(o.status.toLowerCase()));
    const now = new Date();
    
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfYesterday = new Date(startOfToday.getTime() - (24 * 60 * 60 * 1000));
    const startOfWeek = new Date(startOfToday.getTime() - (7 * 24 * 60 * 60 * 1000));
    const startOfMonth = new Date(startOfToday.getTime() - (30 * 24 * 60 * 60 * 1000));

    const todaySales = completed
      .filter((o) => new Date(o.created_at) >= startOfToday)
      .reduce((s, o) => s + Number(o.total_amount || 0), 0);

    const yesterdaySales = completed
      .filter((o) => {
        const d = new Date(o.created_at);
        return d >= startOfYesterday && d < startOfToday;
      })
      .reduce((s, o) => s + Number(o.total_amount || 0), 0);

    const weekSales = completed
      .filter((o) => new Date(o.created_at) >= startOfWeek)
      .reduce((s, o) => s + Number(o.total_amount || 0), 0);

    const monthSales = completed
      .filter((o) => new Date(o.created_at) >= startOfMonth)
      .reduce((s, o) => s + Number(o.total_amount || 0), 0);

    let dayGrowth = 0;
    if (yesterdaySales > 0) {
      dayGrowth = ((todaySales - yesterdaySales) / yesterdaySales) * 100;
    }

    return {
      todaySales,
      yesterdaySales,
      weekSales,
      monthSales,
      dayGrowth,
    };
  }, [orders]);

  const healthScore = useMemo(() => calculateBusinessHealth(orders, customers, products), [orders, customers, products]);
  const productPerformance = useMemo(() => calculateProductMetrics(orders, products), [orders, products]);
  const customerAnalytics = useMemo(() => calculateCustomerMetrics(orders, customers), [orders, customers]);

  const kpis = useMemo(() => {
    return calculateRevenueMetrics(orders, orders);
  }, [orders]);

  const quickInsightsList = useMemo(() => generateQuickInsights(orders, products, kpis), [orders, products, kpis]);

  const bestCustomerName = customerAnalytics.topCustomersList[0]?.name || "None";
  const mostProfitableProduct = productPerformance.highestMarginProducts[0]?.name || "None";
  const topCategoryName = productPerformance.topRevenueProducts[0]?.name || "None";

  const getHealthLabel = (score: number) => {
    if (score >= 85) return { label: "Excellent", color: "text-emerald-500", bg: "bg-emerald-50/50 dark:bg-emerald-950/10 border-emerald-200 dark:border-emerald-900/40" };
    if (score >= 70) return { label: "Healthy", color: "text-sky-500", bg: "bg-sky-50/50 dark:bg-sky-950/10 border-sky-200 dark:border-sky-900/40" };
    if (score >= 50) return { label: "Average", color: "text-amber-500", bg: "bg-amber-50/50 dark:bg-amber-950/10 border-amber-200 dark:border-amber-900/40" };
    return { label: "Needs Review", color: "text-rose-500", bg: "bg-rose-50/50 dark:bg-rose-950/10 border-rose-200 dark:border-rose-900/40" };
  };

  const healthLabel = getHealthLabel(healthScore);

  return (
    <div className="space-y-6">
      {/* Executive stats KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Today */}
        <div className="p-3.5 border rounded-xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">
            Today's Sales
          </span>
          <div className="flex items-baseline justify-between">
            <h4 className="text-lg font-black text-zinc-900 dark:text-white">
              {formatCurrency(stats.todaySales)}
            </h4>
            {stats.dayGrowth !== 0 && (
              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${stats.dayGrowth >= 0 ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"}`}>
                {stats.dayGrowth >= 0 ? "+" : ""}{stats.dayGrowth.toFixed(0)}%
              </span>
            )}
          </div>
          <p className="text-[10px] text-zinc-450 font-semibold mt-1">Yesterday: {formatCurrency(stats.yesterdaySales)}</p>
        </div>

        {/* KPI 2: Week */}
        <div className="p-3.5 border rounded-xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">
            Sales Last 7 Days
          </span>
          <h4 className="text-lg font-black text-zinc-900 dark:text-white">
            {formatCurrency(stats.weekSales)}
          </h4>
          <p className="text-[10px] text-zinc-400 font-semibold mt-1">Staggered weekly total</p>
        </div>

        {/* KPI 3: Month */}
        <div className="p-3.5 border rounded-xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">
            Sales Last 30 Days
          </span>
          <h4 className="text-lg font-black text-zinc-900 dark:text-white">
            {formatCurrency(stats.monthSales)}
          </h4>
          <p className="text-[10px] text-zinc-400 font-semibold mt-1">Staggered monthly total</p>
        </div>

        {/* KPI 4: Top Category */}
        <div className="p-3.5 border rounded-xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">
            Highest Category
          </span>
          <h4 className="text-lg font-black text-[#8CC0EB] truncate">
            {productPerformance.bestCategory}
          </h4>
          <p className="text-[10px] text-zinc-450 font-semibold mt-1">Worst Category: {productPerformance.worstCategory}</p>
        </div>
      </div>

      {/* Health score and Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Business Health Score Card */}
        <div className={`p-4 border rounded-2xl flex flex-col justify-between ${healthLabel.bg} col-span-1`}>
          <div>
            <div className="flex items-center gap-1.5">
              <Activity className="w-4.5 h-4.5 text-zinc-500" />
              <h4 className="text-sm font-bold text-zinc-900 dark:text-white">Business Health</h4>
            </div>
            <div className="flex items-baseline gap-2 mt-4">
              <span className="text-4xl font-black text-zinc-950 dark:text-zinc-50">{healthScore}</span>
              <span className="text-sm font-bold text-zinc-400">/ 100</span>
            </div>
            <p className={`text-xs font-black uppercase tracking-wider mt-1.5 ${healthLabel.color}`}>
              Status: {healthLabel.label}
            </p>
          </div>
          <p className="text-[10px] text-zinc-400 font-semibold mt-6 leading-relaxed">
            Composite metrics based on: Revenue growth (30%), Customer repeats (20%), Stock turnover (20%), Completion ratios (20%), and Cancellation limits (10%).
          </p>
        </div>

        {/* Executive Highlights Award Card */}
        <div className="p-4 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 space-y-3.5 col-span-1">
          <div className="flex items-center gap-1.5">
            <Award className="w-4.5 h-4.5 text-amber-500" />
            <h4 className="text-sm font-bold text-zinc-900 dark:text-white">Leaderboard Records</h4>
          </div>
          <div className="space-y-3 text-xs">
            <div>
              <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Top Customer</p>
              <p className="font-extrabold text-zinc-900 dark:text-white mt-0.5">{bestCustomerName}</p>
            </div>
            <div>
              <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Most Profitable SKU</p>
              <p className="font-extrabold text-zinc-900 dark:text-white mt-0.5">{mostProfitableProduct}</p>
            </div>
            <div>
              <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Top Revenue Item</p>
              <p className="font-extrabold text-zinc-900 dark:text-white mt-0.5">{topCategoryName}</p>
            </div>
          </div>
        </div>

        {/* Quick Insights List */}
        <div className="p-4 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 space-y-3.5 col-span-1">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-4.5 h-4.5 text-indigo-500" />
            <h4 className="text-sm font-bold text-zinc-900 dark:text-white">Quick Insights</h4>
          </div>
          <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
            {quickInsightsList.map((ins, idx) => (
              <div key={idx} className="flex gap-2 items-start text-xs font-semibold text-zinc-650 dark:text-zinc-350">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0 mt-0.5" />
                <span>{ins}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
