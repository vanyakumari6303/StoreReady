"use client";

/**
 * CategoryRevenueChart — Custom horizontal bar chart representing category revenue distribution.
 * Displays category name, total revenue, and units sold.
 * Includes interactive hover state and percentage progress bars.
 */

import React from "react";
import { CategoryRevenue } from "@/lib/analytics";
import { formatCurrency } from "@/lib/utils/currency";
import { LayoutGrid } from "lucide-react";

interface Props {
  data: CategoryRevenue[];
}

export default function CategoryRevenueChart({ data }: Props) {
  if (!data || data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-3">
        <LayoutGrid className="w-10 h-10" style={{ color: "var(--sr-text-muted)" }} />
        <p className="text-sm font-medium" style={{ color: "var(--sr-text-muted)" }}>
          No category sales data available for this period.
        </p>
      </div>
    );
  }

  const maxRevenue = Math.max(...data.map((c) => c.revenue), 1);
  const colors = [
    "var(--sr-primary)",
    "#9AB17A",
    "#F6AD55",
    "#ECC94B",
    "#FC8181",
    "#BFDDF0",
  ];

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {data.map((c, i) => {
          const barPct = (c.revenue / maxRevenue) * 100;
          const color = colors[i % colors.length];

          return (
            <div
              key={c.category}
              className="p-3 rounded-xl border transition-all duration-200 group"
              style={{
                backgroundColor: "var(--sr-surface)",
                borderColor: "var(--sr-border-subtle)",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = "var(--sr-border)";
                (e.currentTarget as HTMLElement).style.backgroundColor = "var(--sr-surface-hover)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = "var(--sr-border-subtle)";
                (e.currentTarget as HTMLElement).style.backgroundColor = "var(--sr-surface)";
              }}
            >
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-bold truncate max-w-[150px]" style={{ color: "var(--sr-text-primary)" }}>
                  {c.category}
                </span>
                <div className="flex items-center gap-3">
                  <span className="font-medium" style={{ color: "var(--sr-text-secondary)" }}>
                    {c.units} units
                  </span>
                  <span className="font-extrabold" style={{ color: "var(--sr-text-primary)" }}>
                    {formatCurrency(c.revenue)}
                  </span>
                  <span className="font-bold rounded px-1.5 py-0.5" style={{ backgroundColor: color + "20", color: color }}>
                    {c.percentage}%
                  </span>
                </div>
              </div>

              {/* Progress bar container */}
              <div className="w-full h-2 rounded-full" style={{ backgroundColor: "var(--sr-border-subtle)" }}>
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${barPct}%`,
                    backgroundColor: color,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
