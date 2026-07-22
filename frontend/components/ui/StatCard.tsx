"use client";

import React from "react";
import { ArrowUp, ArrowDown } from "lucide-react";

interface StatCardProps {
  label?: string;
  title?: string;
  value: string | number;
  sub?: string;
  icon?: string;
  trend?: {
    value: number | string;
    isPositive: boolean;
  };
  color?: string;
  className?: string;
}

export default function StatCard({
  label,
  title,
  value,
  sub,
  trend,
  color,
  className = "",
}: StatCardProps) {
  const displayLabel = title ?? label ?? "";
  return (
    <div
      className={`p-5 border rounded-[18px] bg-white border-[#E4E8E3] shadow-sm space-y-2 ${className}`}
    >
      <span className="text-[9px] font-black text-zinc-400 uppercase tracking-wider block">
        {displayLabel}
      </span>
      <div className="flex items-baseline justify-between">
        <h3
          className="text-lg font-black tracking-tight"
          style={{ color: color || "var(--sr-text-primary)" }}
        >
          {value}
        </h3>
        {trend && (
          <span
            className={`inline-flex items-center gap-0.5 text-[9px] font-black rounded px-1.5 py-0.5 ${
              trend.isPositive
                ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20"
                : "bg-rose-50 text-rose-500 dark:bg-rose-950/20"
            }`}
          >
            {trend.isPositive ? <ArrowUp className="w-2.5 h-2.5" /> : <ArrowDown className="w-2.5 h-2.5" />}
            {trend.value}
          </span>
        )}
      </div>
      {sub && (
        <p className="text-[9px] text-zinc-400 font-semibold leading-tight">
          {sub}
        </p>
      )}
    </div>
  );
}
