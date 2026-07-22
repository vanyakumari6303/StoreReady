"use client";

/**
 * TopProductsTable — Sortable table of top revenue-generating products.
 *
 * Columns: Rank | Product Name | Units Sold | Revenue | Avg Order Value
 * Sorting: Click any column header to toggle asc/desc.
 */

import React, { useState, useMemo } from "react";
import { ArrowUpDown, ArrowUp, ArrowDown, TrendingUp } from "lucide-react";
import { TopProduct } from "@/lib/analytics";
import { formatCurrency } from "@/lib/utils/currency";

type SortKey = "product_name" | "units_sold" | "revenue" | "avg_order_value";
type SortDir = "asc" | "desc";

interface Props {
  products: TopProduct[];
}

function SortIcon({ col, sort }: { col: SortKey; sort: { key: SortKey; dir: SortDir } }) {
  if (sort.key !== col) return <ArrowUpDown className="w-3.5 h-3.5 opacity-40" />;
  return sort.dir === "asc"
    ? <ArrowUp className="w-3.5 h-3.5" style={{ color: "var(--sr-primary)" }} />
    : <ArrowDown className="w-3.5 h-3.5" style={{ color: "var(--sr-primary)" }} />;
}

export default function TopProductsTable({ products }: Props) {
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({
    key: "revenue",
    dir: "desc",
  });

  const toggle = (key: SortKey) =>
    setSort((s) => ({ key, dir: s.key === key && s.dir === "desc" ? "asc" : "desc" }));

  const sorted = useMemo(() => {
    return [...products].sort((a, b) => {
      const av = a[sort.key];
      const bv = b[sort.key];
      const cmp = typeof av === "string" ? av.localeCompare(bv as string) : (av as number) - (bv as number);
      return sort.dir === "asc" ? cmp : -cmp;
    });
  }, [products, sort]);

  if (!products || products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-3">
        <TrendingUp className="w-10 h-10" style={{ color: "var(--sr-text-muted)" }} />
        <p className="text-sm font-medium" style={{ color: "var(--sr-text-muted)" }}>
          No product sales data for this period.
        </p>
      </div>
    );
  }

  const cols: { key: SortKey; label: string; align: "left" | "right" }[] = [
    { key: "product_name", label: "Product Name", align: "left" },
    { key: "units_sold", label: "Units Sold", align: "right" },
    { key: "revenue", label: "Revenue", align: "right" },
    { key: "avg_order_value", label: "Avg Order Value", align: "right" },
  ];

  const maxRevenue = Math.max(...sorted.map((p) => p.revenue), 1);

  return (
    <div className="overflow-x-auto -mx-1">
      <table className="w-full text-sm border-collapse min-w-[560px]">
        <thead>
          <tr className="border-b" style={{ borderColor: "var(--sr-border-subtle)" }}>
            <th className="py-3 px-2 text-left w-8">
              <span className="text-xs font-bold" style={{ color: "var(--sr-text-muted)" }}>#</span>
            </th>
            {cols.map((c) => (
              <th
                key={c.key}
                className={`py-3 px-2 ${c.align === "right" ? "text-right" : "text-left"} cursor-pointer select-none`}
                onClick={() => toggle(c.key)}
              >
                <span
                  className={`inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide transition-colors ${
                    sort.key === c.key ? "" : "opacity-60"
                  }`}
                  style={{
                    color: sort.key === c.key ? "var(--sr-text-primary)" : "var(--sr-text-muted)",
                    flexDirection: c.align === "right" ? "row-reverse" : "row",
                  }}
                >
                  {c.label}
                  <SortIcon col={c.key} sort={sort} />
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((p, i) => {
            const barPct = (p.revenue / maxRevenue) * 100;
            return (
              <tr
                key={p.product_id}
                className="border-b last:border-b-0 group transition-colors"
                style={{ borderColor: "var(--sr-border-subtle)" }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.backgroundColor = "var(--sr-border-subtle)")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.backgroundColor = "transparent")
                }
              >
                {/* Rank */}
                <td className="py-3 px-2">
                  <span
                    className="inline-flex items-center justify-center w-6 h-6 rounded-lg text-xs font-bold"
                    style={{
                      backgroundColor: i < 3 ? "var(--sr-primary)" : "var(--sr-border-subtle)",
                      color: i < 3 ? "#2D3748" : "var(--sr-text-muted)",
                    }}
                  >
                    {i + 1}
                  </span>
                </td>
                {/* Name with inline revenue bar */}
                <td className="py-3 px-2">
                  <div>
                    <p className="font-semibold text-sm truncate max-w-[200px]" style={{ color: "var(--sr-text-primary)" }}>
                      {p.product_name}
                    </p>
                    <div className="mt-1 h-1 rounded-full" style={{ backgroundColor: "var(--sr-border-subtle)" }}>
                      <div
                        className="h-1 rounded-full transition-all duration-500"
                        style={{ width: `${barPct}%`, backgroundColor: "#8CC0EB" }}
                      />
                    </div>
                  </div>
                </td>
                {/* Units */}
                <td className="py-3 px-2 text-right font-semibold" style={{ color: "var(--sr-text-primary)" }}>
                  {p.units_sold.toLocaleString()}
                </td>
                {/* Revenue */}
                <td className="py-3 px-2 text-right font-bold" style={{ color: "var(--sr-text-primary)" }}>
                  {formatCurrency(p.revenue)}
                </td>
                {/* AOV */}
                <td className="py-3 px-2 text-right font-medium" style={{ color: "var(--sr-text-secondary)" }}>
                  {formatCurrency(p.avg_order_value)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
