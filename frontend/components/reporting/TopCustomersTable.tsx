"use client";

import React from "react";

export default function TopCustomersTable() {
  const topCustomers = [
    { rank: 1, name: "Amit Sharma", tier: "Gold", ltv: 34500 },
    { rank: 2, name: "Priya Patel", tier: "Platinum", ltv: 28200 },
    { rank: 3, name: "Rohan Das", tier: "Silver", ltv: 12500 },
  ];

  return (
    <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4 font-sans shadow-lg">
      <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-150 pb-2">
        Highest Lifetime Value (LTV) Members
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-zinc-400 text-left border-b border-zinc-100 pb-2">
              <th className="pb-2">Rank</th>
              <th className="pb-2">Customer Profile</th>
              <th className="pb-2 text-center">Loyalty Pass</th>
              <th className="pb-2 text-right">LTV spend</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-50">
            {topCustomers.map((c) => (
              <tr key={c.rank}>
                <td className="py-2.5 font-bold text-indigo-650">#{c.rank}</td>
                <td className="py-2.5 font-semibold text-zinc-800 dark:text-zinc-100">{c.name}</td>
                <td className="py-2.5 text-center">
                  <span className="px-2 py-0.5 rounded-full bg-zinc-50 dark:bg-zinc-850 font-bold uppercase tracking-wider text-[10px]">
                    {c.tier}
                  </span>
                </td>
                <td className="py-2.5 text-right font-black">₹{c.ltv.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
export { TopCustomersTable as CustomerRankingsView };
