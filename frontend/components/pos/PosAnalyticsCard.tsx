"use client";

import React from "react";

interface Props {
  analytics: {
    totalSales: number;
    transactionCount: number;
    averageBasketSize?: number;
    paymentMix?: Record<string, number>;
  };
}

export default function PosAnalyticsCard({ analytics }: Props) {
  const { totalSales, transactionCount, averageBasketSize = 0, paymentMix = { cash: 0, card: 0, upi: 0, wallet: 0 } } = analytics;

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 font-sans">
      <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <span className="text-xs text-zinc-400 font-semibold block uppercase tracking-wider">Total Sales (POS)</span>
        <h4 className="text-xl font-black text-indigo-650 dark:text-indigo-400 mt-2">₹{totalSales.toLocaleString()}</h4>
      </div>

      <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <span className="text-xs text-zinc-400 font-semibold block uppercase tracking-wider">Transactions Count</span>
        <h4 className="text-xl font-black text-zinc-800 dark:text-zinc-100 mt-2">{transactionCount} completed</h4>
      </div>

      <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <span className="text-xs text-zinc-400 font-semibold block uppercase tracking-wider">Average Basket Size</span>
        <h4 className="text-xl font-black text-zinc-800 dark:text-zinc-100 mt-2">{averageBasketSize} items/sale</h4>
      </div>

      <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <span className="text-xs text-zinc-400 font-semibold block uppercase tracking-wider">Payment Breakdown</span>
        <div className="grid grid-cols-2 gap-1 text-[10px] mt-1.5 text-zinc-500">
          <div>Cash: <strong className="text-zinc-700 dark:text-zinc-300">₹{paymentMix.cash || 0}</strong></div>
          <div>Card: <strong className="text-zinc-700 dark:text-zinc-300">₹{paymentMix.card || 0}</strong></div>
          <div>UPI: <strong className="text-zinc-700 dark:text-zinc-300">₹{paymentMix.upi || 0}</strong></div>
          <div>Wallet: <strong className="text-zinc-700 dark:text-zinc-300">₹{paymentMix.wallet || 0}</strong></div>
        </div>
      </div>
    </div>
  );
}
