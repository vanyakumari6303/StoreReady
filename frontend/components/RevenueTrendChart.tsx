"use client";

/**
 * RevenueTrendChart — Composed Chart combining Bar (orders) + Line (revenue)
 * Migrated from recharts-mock to real Recharts (Stabilization Sprint).
 */

import {
  ResponsiveContainer,
  ComposedChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  Bar,
  Line,
} from "recharts";
import { formatCurrency } from "@/lib/utils/currency";
import { TrendDataPoint } from "@/lib/analytics/types";

interface Props {
  data: TrendDataPoint[];
  height?: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: any[];
  label?: any;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="rounded-xl border px-3 py-2 shadow-lg text-xs font-semibold space-y-1"
      style={{
        backgroundColor: "var(--sr-surface, #fff)",
        borderColor: "var(--sr-border, #e4e4e7)",
        color: "var(--sr-text-primary, #18181b)",
      }}
    >
      <p className="font-black text-zinc-500 mb-1">{label}</p>
      {payload.map((entry: any) => (
        <div key={entry.dataKey} className="flex items-center gap-2">
          <span
            className="w-2 h-2 rounded-full flex-shrink-0"
            style={{ backgroundColor: entry.color }}
          />
          <span className="capitalize text-zinc-600 dark:text-zinc-400">
            {entry.dataKey === "revenue" ? "Revenue" : "Orders"}:
          </span>
          <span className="font-black">
            {entry.dataKey === "revenue"
              ? formatCurrency(entry.value)
              : `${entry.value} orders`}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function RevenueTrendChart({ data, height = 280 }: Props) {
  if (!data || data.length === 0) {
    return (
      <div
        className="flex items-center justify-center text-sm h-40 font-semibold"
        style={{ color: "var(--sr-text-muted)" }}
      >
        No trend data available for this period.
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data} margin={{ top: 4, right: 12, bottom: 0, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--sr-border, #e4e4e7)" strokeOpacity={0.5} />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 10, fontWeight: 700, fill: "#9ca3af" }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          yAxisId="left"
          tick={{ fontSize: 10, fontWeight: 700, fill: "#9ca3af" }}
          axisLine={false}
          tickLine={false}
          width={60}
          tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
        />
        <YAxis
          yAxisId="right"
          orientation="right"
          tick={{ fontSize: 10, fontWeight: 700, fill: "#9ca3af" }}
          axisLine={false}
          tickLine={false}
          width={40}
          allowDecimals={false}
        />
        <Tooltip content={<CustomTooltip />} />
        <Legend
          wrapperStyle={{ fontSize: "10px", fontWeight: 700, paddingTop: "8px" }}
          formatter={(value) => (value === "revenue" ? "Revenue (₹)" : "Orders")}
        />
        <Bar
          yAxisId="left"
          dataKey="revenue"
          fill="#8CC0EB"
          radius={[3, 3, 0, 0]}
          maxBarSize={40}
        />
        <Line
          yAxisId="right"
          dataKey="orders"
          stroke="#9AB17A"
          strokeWidth={2.5}
          dot={{ r: 3, fill: "#9AB17A", strokeWidth: 0 }}
          activeDot={{ r: 5 }}
          type="monotone"
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
