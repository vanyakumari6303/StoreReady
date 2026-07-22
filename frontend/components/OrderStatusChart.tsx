"use client";

/**
 * OrderStatusChart — SVG Donut chart for order status distribution.
 *
 * Shows all order statuses as a donut slice with:
 *  - Interactive hover highlighting
 *  - Percentage labels
 *  - Legend with counts
 */

import React, { useState } from "react";
import { ORDER_STATUS_COLORS, ORDER_STATUS_LABELS } from "@/lib/analytics";
import { ShoppingCart } from "lucide-react";

interface OrderStatusCount {
  status: string;
  count: number;
  percentage: number;
  color: string;
}

interface Props {
  statusCounts: OrderStatusCount[];
}

export default function OrderStatusChart({ statusCounts }: Props) {
  const [hovered, setHovered] = useState<string | null>(null);

  if (!statusCounts || statusCounts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-3">
        <ShoppingCart className="w-10 h-10" style={{ color: "var(--sr-text-muted)" }} />
        <p className="text-sm font-medium" style={{ color: "var(--sr-text-muted)" }}>
          No order data available for this period.
        </p>
      </div>
    );
  }

  const total = statusCounts.reduce((s, c) => s + c.count, 0);
  const cx = 90;
  const cy = 90;
  const R = 70;
  const innerR = 46;

  // Build donut slices
  interface SliceInfo {
    status: string;
    count: number;
    percentage: number;
    color: string;
    startAngle: number;
    endAngle: number;
  }

  const slices: SliceInfo[] = statusCounts.map((s, idx) => {
    const prevSum = statusCounts.slice(0, idx).reduce((sum, item) => sum + item.count, 0);
    const startAngle = (prevSum / total) * 2 * Math.PI - Math.PI / 2;
    const endAngle = ((prevSum + s.count) / total) * 2 * Math.PI - Math.PI / 2;
    return {
      status: s.status,
      count: s.count,
      percentage: s.percentage,
      color: s.color,
      startAngle,
      endAngle,
    };
  });

  function polarToCartesian(angle: number, r: number) {
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  }

  function slicePath(s: SliceInfo, expand = false) {
    const r = expand ? R + 5 : R;
    const ir = expand ? innerR - 2 : innerR;
    const p1 = polarToCartesian(s.startAngle, r);
    const p2 = polarToCartesian(s.endAngle, r);
    const p3 = polarToCartesian(s.endAngle, ir);
    const p4 = polarToCartesian(s.startAngle, ir);
    const large = s.endAngle - s.startAngle > Math.PI ? 1 : 0;
    return [
      `M ${p1.x} ${p1.y}`,
      `A ${r} ${r} 0 ${large} 1 ${p2.x} ${p2.y}`,
      `L ${p3.x} ${p3.y}`,
      `A ${ir} ${ir} 0 ${large} 0 ${p4.x} ${p4.y}`,
      "Z",
    ].join(" ");
  }

  const activeSlice = hovered ? statusCounts.find((s) => s.status === hovered) : null;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      {/* Donut SVG */}
      <div className="flex-shrink-0 relative">
        <svg width={180} height={180} viewBox="0 0 180 180">
          {slices.map((s) => (
            <path
              key={s.status}
              d={slicePath(s, hovered === s.status)}
              fill={s.color}
              opacity={hovered && hovered !== s.status ? 0.35 : 1}
              onMouseEnter={() => setHovered(s.status)}
              onMouseLeave={() => setHovered(null)}
              style={{ cursor: "pointer", transition: "opacity 0.2s" }}
            />
          ))}

          {/* Center text */}
          <text x={cx} y={cy - 8} textAnchor="middle" fontSize={22} fontWeight="800" fill="var(--sr-text-primary)" fontFamily="inherit">
            {activeSlice ? activeSlice.count : total}
          </text>
          <text x={cx} y={cy + 10} textAnchor="middle" fontSize={9} fill="var(--sr-text-muted)" fontFamily="inherit">
            {activeSlice ? (ORDER_STATUS_LABELS[activeSlice.status] ?? activeSlice.status) : "Total Orders"}
          </text>
          {activeSlice && (
            <text x={cx} y={cy + 24} textAnchor="middle" fontSize={11} fontWeight="700" fill={activeSlice.color} fontFamily="inherit">
              {activeSlice.percentage}%
            </text>
          )}
        </svg>
      </div>

      {/* Legend */}
      <div className="flex flex-col gap-1.5 flex-1 min-w-0">
        {statusCounts.map((s) => (
          <div
            key={s.status}
            className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg cursor-pointer transition-all duration-150"
            style={{
              backgroundColor: hovered === s.status ? "var(--sr-border-subtle)" : "transparent",
            }}
            onMouseEnter={() => setHovered(s.status)}
            onMouseLeave={() => setHovered(null)}
          >
            <span
              className="w-2.5 h-2.5 rounded-full flex-shrink-0"
              style={{ backgroundColor: s.color }}
            />
            <span
              className="text-xs font-medium flex-1 truncate"
              style={{ color: "var(--sr-text-secondary)" }}
            >
              {ORDER_STATUS_LABELS[s.status] ?? s.status}
            </span>
            <span className="text-xs font-bold" style={{ color: "var(--sr-text-primary)" }}>
              {s.count}
            </span>
            <span
              className="text-xs font-semibold w-9 text-right"
              style={{ color: "var(--sr-text-muted)" }}
            >
              {s.percentage}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
