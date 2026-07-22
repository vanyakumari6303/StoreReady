"use client";

import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

interface Props {
  data: { month: string; short: string; count: number }[];
}

export default function CustomerGrowthChart({ data }: Props) {
  return (
    <ResponsiveContainer width="100%" height={140}>
      <BarChart data={data} barSize={28} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
        <XAxis
          dataKey="short"
          tick={{ fontSize: 10, fontWeight: 700, fill: "#9ca3af" }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 10, fontWeight: 700, fill: "#9ca3af" }}
          axisLine={false}
          tickLine={false}
          allowDecimals={false}
        />
        <Tooltip
          contentStyle={{
            background: "var(--sr-surface, #fff)",
            border: "1px solid #e4e4e7",
            borderRadius: "8px",
            fontSize: "11px",
            fontWeight: 700,
          }}
          formatter={(v: number) => [`${v} signups`, "New customers"]}
          labelFormatter={(label) =>
            data.find((d) => d.short === label)?.month || label
          }
        />
        <Bar dataKey="count" radius={[4, 4, 0, 0]}>
          {data.map((_, i) => (
            <Cell
              key={i}
              fill={i === data.length - 1 ? "#6366f1" : "#c7d2fe"}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
