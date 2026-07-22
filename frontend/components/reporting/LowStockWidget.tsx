"use client";

import React from "react";

export default function LowStockWidget() {
  const alerts = [
    { id: "p3", name: "Farm Fresh Milk 500ml", stock: 3, category: "Dairy" },
    { id: "p1", name: "Premium Basmati Rice", stock: 5, category: "Grains" },
  ];

  return (
    <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4 font-sans shadow-lg">
      <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-150 pb-2">
        Low Stock Warnings Alerts
      </h3>
      <div className="space-y-2">
        {alerts.map((a) => (
          <div key={a.id} className="p-3 rounded-xl bg-red-50/50 dark:bg-red-950/10 border border-red-100 flex justify-between items-center text-xs">
            <div>
              <div className="font-bold text-zinc-850 dark:text-zinc-100">{a.name}</div>
              <div className="text-[10px] text-zinc-400">{a.category}</div>
            </div>
            <span className="font-extrabold text-red-650">{a.stock} left</span>
          </div>
        ))}
      </div>
    </div>
  );
}
export { LowStockWidget as LowStockWarningsView };
