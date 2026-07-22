"use client";

import React, { useMemo } from "react";
import { Customer, SalesOrder } from "@/types/api";
import { calculateCustomerMetrics } from "@/lib/analytics";
import { formatCurrency } from "@/lib/utils/currency";
import { UserCheck, Users, ShoppingBag, Target, Star, LineChart } from "lucide-react";

interface Props {
  customers: Customer[];
  orders: SalesOrder[];
}

export default function CustomerAnalytics({ customers, orders }: Props) {
  const metrics = useMemo(() => calculateCustomerMetrics(orders, customers), [orders, customers]);

  const totalSpend = useMemo(() => {
    return metrics.topCustomersList.reduce((s, c) => s + c.totalSpend, 0);
  }, [metrics]);

  const avgSpendPerOrder = useMemo(() => {
    const totalOrders = orders.length;
    if (totalOrders === 0) return 0;
    return totalSpend / totalOrders;
  }, [orders, totalSpend]);

  return (
    <div className="space-y-6">
      {/* 5 Customer KPIs Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {/* KPI 1: Total */}
        <div className="p-3.5 border rounded-xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-1.5 text-zinc-400 text-xs font-bold uppercase tracking-wider mb-1">
            <Users className="w-3.5 h-3.5 text-sky-500" />
            Total Customers
          </div>
          <h4 className="text-lg font-black text-zinc-900 dark:text-white">
            {metrics.totalCustomers}
          </h4>
          <p className="text-[10px] text-zinc-400 font-semibold mt-1">Total registered accounts</p>
        </div>

        {/* KPI 2: Active */}
        <div className="p-3.5 border rounded-xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-1.5 text-zinc-400 text-xs font-bold uppercase tracking-wider mb-1">
            <UserCheck className="w-3.5 h-3.5 text-emerald-500" />
            Active Accounts
          </div>
          <h4 className="text-lg font-black text-zinc-900 dark:text-white">
            {metrics.activeCustomers}
          </h4>
          <p className="text-[10px] text-zinc-400 font-semibold mt-1">Status marked as active</p>
        </div>

        {/* KPI 3: Repeat purchase rate */}
        <div className="p-3.5 border rounded-xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-1.5 text-zinc-400 text-xs font-bold uppercase tracking-wider mb-1">
            <ShoppingBag className="w-3.5 h-3.5 text-amber-500" />
            Repeat Rate
          </div>
          <h4 className="text-lg font-black text-zinc-900 dark:text-white">
            {metrics.repeatPurchaseRate.toFixed(0)}%
          </h4>
          <p className="text-[10px] text-zinc-450 font-semibold mt-1">{metrics.repeatCustomers} loyalty accounts</p>
        </div>

        {/* KPI 4: Avg spend */}
        <div className="p-3.5 border rounded-xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-1.5 text-zinc-400 text-xs font-bold uppercase tracking-wider mb-1">
            <Star className="w-3.5 h-3.5 text-purple-500" />
            Avg Order Spend
          </div>
          <h4 className="text-lg font-black text-zinc-900 dark:text-white">
            {formatCurrency(avgSpendPerOrder)}
          </h4>
          <p className="text-[10px] text-zinc-400 font-semibold mt-1">Average spent per ticket</p>
        </div>

        {/* KPI 5: Avg orders count */}
        <div className="p-3.5 border rounded-xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-1.5 text-zinc-400 text-xs font-bold uppercase tracking-wider mb-1">
            <Target className="w-3.5 h-3.5 text-rose-500" />
            Avg Order Ratio
          </div>
          <h4 className="text-lg font-black text-zinc-900 dark:text-white">
            {metrics.avgOrdersPerCustomer.toFixed(1)}
          </h4>
          <p className="text-[10px] text-zinc-400 font-semibold mt-1">Average transactions/user</p>
        </div>
      </div>

      {/* Segments & Leaderboard */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Customer Segments distribution */}
        <div className="p-4 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 space-y-3 col-span-1 md:col-span-1">
          <h4 className="text-sm font-bold text-zinc-900 dark:text-white">Buyer Segmentation</h4>
          <div className="space-y-4">
            {metrics.customerSegments.map((s) => (
              <div key={s.segment} className="space-y-1 text-xs">
                <div className="flex justify-between font-bold">
                  <span className="text-zinc-600 dark:text-zinc-300">{s.segment.split(" (")[0]}</span>
                  <span className="text-zinc-950 dark:text-zinc-50">
                    {s.count} ({s.percentage}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-zinc-100 dark:bg-zinc-800">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${s.percentage}%`, backgroundColor: s.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Spend Customers List */}
        <div className="p-4 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 space-y-3 col-span-1 md:col-span-1">
          <h4 className="text-sm font-bold text-zinc-900 dark:text-white">Top 5 Spending Accounts</h4>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800 text-xs">
            {metrics.topCustomersList.map((c) => (
              <div key={c.name} className="py-2 flex justify-between items-center first:pt-0 last:pb-0">
                <div>
                  <p className="font-extrabold text-zinc-900 dark:text-white truncate max-w-[130px]">{c.name}</p>
                  <p className="text-[10px] text-zinc-400 font-semibold">{c.orderCount} orders completed</p>
                </div>
                <span className="font-black text-[#8CC0EB]">
                  {formatCurrency(c.totalSpend)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Customer Growth sparked line */}
        <div className="p-4 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 space-y-3 col-span-1 md:col-span-1">
          <div className="flex items-center gap-1.5">
            <LineChart className="w-4 h-4 text-[#9AB17A]" />
            <h4 className="text-sm font-bold text-zinc-900 dark:text-white">Customer Base Growth</h4>
          </div>
          <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
            {metrics.customerGrowth.map((g) => (
              <div key={g.label} className="flex justify-between items-center text-xs py-1.5 border-b border-zinc-100 dark:border-zinc-800 last:border-0">
                <span className="font-bold text-zinc-650 dark:text-zinc-350">{g.label}</span>
                <span className="font-extrabold text-zinc-900 dark:text-white">
                  {g.count} accounts total
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
