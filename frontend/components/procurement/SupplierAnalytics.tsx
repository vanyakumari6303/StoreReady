"use client";

import React from "react";
import type { SupplierPerformanceKPIs } from "@/lib/procurement/types";

interface Props {
  kpis: SupplierPerformanceKPIs[];
}

export default function SupplierAnalytics({ kpis }: Props) {
  return (
    <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4">
      <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Supplier Performance Scorecard</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-zinc-50 dark:bg-zinc-900/60 text-zinc-500 text-xs uppercase tracking-wider">
              <th className="px-4 py-3 text-left">Supplier</th>
              <th className="px-4 py-3 text-center">Score</th>
              <th className="px-4 py-3 text-right">On-Time Delivery</th>
              <th className="px-4 py-3 text-right">Fill Rate</th>
              <th className="px-4 py-3 text-right">Damage Rate</th>
              <th className="px-4 py-3 text-right">Spend</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-850">
            {kpis.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-zinc-400">
                  No supplier performance data available.
                </td>
              </tr>
            ) : (
              kpis.map((s) => (
                <tr key={s.supplierId} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-850/30">
                  <td className="px-4 py-3 font-semibold text-zinc-800 dark:text-zinc-100">{s.supplierName}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold ${
                      s.supplierScore >= 80
                        ? "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700"
                        : s.supplierScore >= 50
                        ? "bg-amber-100 dark:bg-amber-900/30 text-amber-700"
                        : "bg-red-100 dark:bg-red-900/30 text-red-700"
                    }`}>
                      {s.supplierScore} / 100
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-zinc-600 dark:text-zinc-300">{s.onTimeDeliveryPercent}%</td>
                  <td className="px-4 py-3 text-right text-zinc-600 dark:text-zinc-300">{s.fillRate}%</td>
                  <td className="px-4 py-3 text-right text-red-500 font-medium">{s.damageRate}%</td>
                  <td className="px-4 py-3 text-right font-bold text-zinc-900 dark:text-zinc-50">
                    ₹{s.totalProcurementSpend.toLocaleString()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
