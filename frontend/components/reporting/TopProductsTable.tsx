"use client";

import React from "react";

export default function TopProductsTable() {
  const topProducts = [
    { rank: 1, name: "Premium Basmati Rice", code: "BAR_P1", quantity: 340, value: 40800 },
    { rank: 2, name: "Organic Sunflower Oil 1L", code: "BAR_P2", quantity: 280, value: 50400 },
    { rank: 3, name: "Red Label Tea 250g", code: "BAR_P4", quantity: 195, value: 18525 },
  ];

  return (
    <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4 font-sans shadow-lg">
      <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-150 pb-2">
        Bestselling Products (Volume)
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-zinc-400 text-left border-b border-zinc-100 pb-2">
              <th className="pb-2">Rank</th>
              <th className="pb-2">Description</th>
              <th className="pb-2 text-right">Units Sold</th>
              <th className="pb-2 text-right">Sales Sum</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-50">
            {topProducts.map((p) => (
              <tr key={p.rank}>
                <td className="py-2.5 font-bold text-indigo-650">#{p.rank}</td>
                <td className="py-2.5">
                  <div className="font-semibold text-zinc-800 dark:text-zinc-100">{p.name}</div>
                  <div className="text-[10px] text-zinc-400 font-mono">{p.code}</div>
                </td>
                <td className="py-2.5 text-right font-semibold">{p.quantity} units</td>
                <td className="py-2.5 text-right font-black">₹{p.value.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
export { TopProductsTable as ProductRankingsView };
