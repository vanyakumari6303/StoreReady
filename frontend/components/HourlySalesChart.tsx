"use client";

/**
 * HourlySalesChart — Renders hourly sales activity as a smooth SVG curve (area wave)
 * representing transaction frequency and volume.
 */

import React, { useMemo, useState } from "react";
import { SalesOrder } from "@/types/api";
import { COMPLETED_STATUSES } from "@/lib/analytics";
import { formatCurrency } from "@/lib/utils/currency";

interface Props {
  orders: SalesOrder[];
}

export default function HourlySalesChart({ orders }: Props) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const hourlyBins = useMemo(() => {
    // 12 slots representing 2-hour segments (e.g. 0-2, 2-4, ..., 22-24)
    const bins = Array.from({ length: 12 }, (_, i) => ({
      label: `${i * 2}:00 - ${(i * 2) + 2}:00`,
      revenue: 0,
      ordersCount: 0,
      startHour: i * 2,
    }));

    const completed = orders.filter((o) => COMPLETED_STATUSES.has(o.status.toLowerCase()));
    
    completed.forEach((o) => {
      const date = new Date(o.created_at);
      const hour = date.getHours();
      const binIdx = Math.min(Math.floor(hour / 2), 11);
      bins[binIdx].revenue += Number(o.total_amount || 0);
      bins[binIdx].ordersCount += 1;
    });

    return bins;
  }, [orders]);

  const maxRevenue = Math.max(...hourlyBins.map((b) => b.revenue), 1);

  // SVG Coordinates calculation
  const width = 600;
  const height = 150;
  const padding = { left: 40, right: 20, top: 15, bottom: 25 };
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;

  const toX = (idx: number) => (idx / 11) * innerW;
  const toY = (val: number) => innerH - (val / maxRevenue) * innerH;

  // Build smooth curve path using bezier control points (simplified catmull-rom or quadratic control points)
  const points = hourlyBins.map((b, idx) => ({
    x: toX(idx),
    y: toY(b.revenue),
  }));

  const curvePath = useMemo(() => {
    if (points.length === 0) return "";
    let d = `M ${points[0].x},${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const curr = points[i];
      const next = points[i + 1];
      const cpX1 = curr.x + (next.x - curr.x) / 3;
      const cpY1 = curr.y;
      const cpX2 = curr.x + (2 * (next.x - curr.x)) / 3;
      const cpY2 = next.y;
      d += ` C ${cpX1},${cpY1} ${cpX2},${cpY2} ${next.x},${next.y}`;
    }
    return d;
  }, [points]);

  const areaPath = useMemo(() => {
    if (!curvePath) return "";
    return `${curvePath} L ${innerW},${innerH} L 0,${innerH} Z`;
  }, [curvePath, innerW, innerH]);

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left - padding.left;
    const step = innerW / 11;
    const idx = Math.min(Math.max(Math.round(mx / step), 0), 11);
    setHoveredIdx(idx);
    setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  const activeBin = hoveredIdx !== null ? hourlyBins[hoveredIdx] : null;

  return (
    <div className="space-y-4">
      {/* Smooth Wave SVG Chart */}
      <div className="relative w-full overflow-hidden select-none">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto overflow-visible"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <defs>
            <linearGradient id="waveGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8CC0EB" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#8CC0EB" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          <g transform={`translate(${padding.left}, ${padding.top})`}>
            {/* Grid Guidelines */}
            {[0, 0.5, 1].map((pct, idx) => (
              <line
                key={idx}
                x1={0}
                y1={pct * innerH}
                x2={innerW}
                y2={pct * innerH}
                stroke="var(--sr-border-subtle)"
                strokeWidth={1}
                strokeDasharray="4 4"
              />
            ))}

            {/* Y Axis labels */}
            {[0, 0.5, 1].map((pct, idx) => {
              const val = maxRevenue - pct * maxRevenue;
              return (
                <text
                  key={idx}
                  x={-8}
                  y={pct * innerH + 3}
                  textAnchor="end"
                  fontSize={9}
                  fill="var(--sr-text-muted)"
                  fontFamily="inherit"
                >
                  {val >= 1000 ? `₹${(val / 1000).toFixed(0)}k` : `₹${val.toFixed(0)}`}
                </text>
              );
            })}

            {/* Wave Area Fill */}
            {areaPath && (
              <path d={areaPath} fill="url(#waveGrad)" />
            )}

            {/* Wave Stroke Line */}
            {curvePath && (
              <path
                d={curvePath}
                fill="none"
                stroke="#8CC0EB"
                strokeWidth={2.5}
                strokeLinecap="round"
              />
            )}

            {/* Interactive dot on hover */}
            {hoveredIdx !== null && points[hoveredIdx] && (
              <>
                <line
                  x1={points[hoveredIdx].x}
                  y1={0}
                  x2={points[hoveredIdx].x}
                  y2={innerH}
                  stroke="var(--sr-border)"
                  strokeWidth={1}
                  strokeDasharray="4 4"
                />
                <circle
                  cx={points[hoveredIdx].x}
                  cy={points[hoveredIdx].y}
                  r={5}
                  fill="#8CC0EB"
                  stroke="white"
                  strokeWidth={2}
                />
              </>
            )}

            {/* X Axis Labels */}
            {hourlyBins.map((bin, idx) => {
              // Show labels for every second slot to avoid overlap
              if (idx % 2 !== 0) return null;
              return (
                <text
                  key={idx}
                  x={toX(idx)}
                  y={innerH + 16}
                  textAnchor="middle"
                  fontSize={9}
                  fill="var(--sr-text-muted)"
                  fontFamily="inherit"
                >
                  {bin.startHour}h
                </text>
              );
            })}
          </g>
        </svg>

        {/* Hover Tooltip card */}
        {activeBin && (
          <div
            className="absolute pointer-events-none z-10 p-2.5 rounded-lg border text-[10px] bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-md w-28"
            style={{
              left: Math.min(mousePos.x + 10, width - 130),
              top: Math.max(mousePos.y - 45, 0),
            }}
          >
            <p className="font-bold text-zinc-950 dark:text-zinc-50">{activeBin.label}</p>
            <p className="text-zinc-450 font-semibold mt-0.5">{activeBin.ordersCount} orders</p>
            <p className="text-[#8CC0EB] font-bold">{formatCurrency(activeBin.revenue)}</p>
          </div>
        )}
      </div>

      {/* Hourly Detail info card */}
      <div
        className="p-3 rounded-xl border flex justify-between items-center text-xs font-semibold"
        style={{
          backgroundColor: "var(--sr-surface)",
          borderColor: "var(--sr-border-subtle)",
        }}
      >
        <div>
          <p className="text-zinc-400 font-bold uppercase tracking-wider">
            {activeBin ? activeBin.label : "Peak Activity Bin"}
          </p>
          <h4 className="text-sm font-extrabold text-zinc-950 dark:text-zinc-50 mt-0.5">
            {activeBin
              ? `${activeBin.ordersCount} transactions`
              : `${hourlyBins.reduce((max, b) => b.ordersCount > max.ordersCount ? b : max, hourlyBins[0]).ordersCount} transactions`}
          </h4>
        </div>
        <div className="text-right">
          <p className="text-zinc-400 font-medium">Accumulated Sales</p>
          <p className="text-sm font-extrabold text-[#8CC0EB] mt-0.5">
            {activeBin
              ? formatCurrency(activeBin.revenue)
              : formatCurrency(hourlyBins.reduce((max, b) => b.revenue > max.revenue ? b : max, hourlyBins[0]).revenue)}
          </p>
        </div>
      </div>
    </div>
  );
}
