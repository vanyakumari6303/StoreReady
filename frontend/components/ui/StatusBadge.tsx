"use client";

import React from "react";
import { ORDER_STATUS_COLORS, ORDER_STATUS_LABELS } from "@/lib/constants/orderStatus";

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export default function StatusBadge({ status, className = "" }: StatusBadgeProps) {
  const normalized = status.toLowerCase();
  const label = ORDER_STATUS_LABELS[normalized] || status;
  const color = ORDER_STATUS_COLORS[normalized] || "#a1a1aa"; // Fallback zinc-400

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded border text-zinc-950 ${className}`}
      style={{
        backgroundColor: color,
        borderColor: `${color}55`,
      }}
    >
      <span className="w-1 h-1 rounded-full bg-zinc-950" />
      {label}
    </span>
  );
}
