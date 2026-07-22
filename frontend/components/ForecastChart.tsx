"use client";

import React, { useMemo, useState } from "react";
import { Product, SalesOrder } from "@/types/api";
import { calculateForecast, FORECAST_DISCLAIMER } from "@/lib/analytics";
import { formatCurrency } from "@/lib/utils/currency";
import { AlertCircle, LineChart, TrendingUp } from "lucide-react";

interface Props {
  products: Product[];
  orders: SalesOrder[];
}

export default function ForecastChart({ products, orders }: Props) {
  const forecast = useMemo(() => calculateForecast(orders, products), [orders, products]);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  // Group history + prediction into one continuous flow for visual rendering
  const chartPoints = useMemo(() => {
    const hist = forecast.historyPoints.slice(-10).map((p) => ({
      label: new Date(p.date).toLocaleDateString("en-IN", { month: "short", day: "numeric" }),
      date: p.date,
      revenue: p.revenue,
      isPrediction: false,
      upper: p.revenue,
      lower: p.revenue,
    }));

    const pred = forecast.predictionPoints.slice(0, 10).map((p) => ({
      label: new Date(p.date).toLocaleDateString("en-IN", { month: "short", day: "numeric" }),
      date: p.date,
      revenue: p.revenue,
      isPrediction: true,
      upper: p.upperConfidence,
      lower: p.lowerConfidence,
    }));

    return [...hist, ...pred];
  }, [forecast]);

  if (chartPoints.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-sm" style={{ color: "var(--sr-text-muted)" }}>
        No historical sales completed yet.
      </div>
    );
  }

  const maxVal = Math.max(...chartPoints.map((p) => p.upper), 1);
  const chartW = 600;
  const chartH = 150;
  const padding = { left: 50, right: 30, top: 15, bottom: 25 };
  const innerW = chartW - padding.left - padding.right;
  const innerH = chartH - padding.top - padding.bottom;

  const toX = (i: number) => (i / (chartPoints.length - 1)) * innerW;
  const toY = (v: number) => innerH - (v / maxVal) * innerH;

  // Build SVG Paths
  const historyPoints = chartPoints.filter((p) => !p.isPrediction);
  const predictionPoints = chartPoints.filter((p) => p.isPrediction);

  const historyPath = historyPoints.length > 1
    ? "M " + historyPoints.map((p, idx) => `${toX(idx)},${toY(p.revenue)}`).join(" L ")
    : "";

  const predictionPath = predictionPoints.length > 1
    ? "M " + chartPoints.map((p, idx) => `${toX(idx)},${toY(p.revenue)}`).slice(historyPoints.length - 1).join(" L ")
    : "";

  // Confidence Bounds Area path
  const confidencePoints = chartPoints.map((p, idx) => ({ x: toX(idx), yTop: toY(p.upper), yBottom: toY(p.lower) }));
  // Filter for prediction index bounds
  const predStartIndex = historyPoints.length - 1;
  const confidencePath = confidencePoints.length > predStartIndex
    ? `M ${confidencePoints[predStartIndex].x},${confidencePoints[predStartIndex].yTop} ` +
      confidencePoints.slice(predStartIndex).map((p) => `L ${p.x},${p.yTop}`).join(" ") +
      " " +
      confidencePoints.slice(predStartIndex).reverse().map((p) => `L ${p.x},${p.yBottom}`).join(" ") +
      " Z"
    : "";

  return (
    <div className="space-y-6">
      {/* 4 Forecast KPIs Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-3 border rounded-xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">
            Next 7 Days Revenue
          </span>
          <h4 className="text-base font-extrabold text-[#8CC0EB]">
            {formatCurrency(forecast.next7DaysRevenue)}
          </h4>
        </div>

        <div className="p-3 border rounded-xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">
            Next 30 Days Revenue
          </span>
          <h4 className="text-base font-extrabold text-[#8CC0EB]">
            {formatCurrency(forecast.next30DaysRevenue)}
          </h4>
        </div>

        <div className="p-3 border rounded-xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">
            Expected Orders (7d)
          </span>
          <h4 className="text-base font-extrabold text-zinc-900 dark:text-white">
            {forecast.expectedOrders7Days} orders
          </h4>
        </div>

        <div className="p-3 border rounded-xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">
            Expected Orders (30d)
          </span>
          <h4 className="text-base font-extrabold text-zinc-900 dark:text-white">
            {forecast.expectedOrders30Days} orders
          </h4>
        </div>
      </div>

      {/* SVG Prediction Area Chart */}
      <div className="p-4 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 space-y-3">
        <div className="flex items-center gap-1.5">
          <LineChart className="w-4 h-4 text-[#8CC0EB]" />
          <h4 className="text-sm font-bold text-zinc-900 dark:text-white">Sales Projection (Regression Analysis)</h4>
        </div>
        <div className="relative w-full overflow-hidden">
          <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-auto overflow-visible select-none">
            <g transform={`translate(${padding.left}, ${padding.top})`}>
              {/* Grid Y Guidelines */}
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
                const val = maxVal - pct * maxVal;
                return (
                  <text
                    key={idx}
                    x={-8}
                    y={pct * innerH + 3}
                    textAnchor="end"
                    fontSize={9}
                    fill="var(--sr-text-muted)"
                  >
                    {val >= 1000 ? `₹${(val / 1000).toFixed(0)}k` : `₹${val.toFixed(0)}`}
                  </text>
                );
              })}

              {/* Confidence interval area */}
              {confidencePath && (
                <path d={confidencePath} fill="#8CC0EB" fillOpacity={0.12} />
              )}

              {/* Historical Spline */}
              {historyPath && (
                <path
                  d={historyPath}
                  fill="none"
                  stroke="#9AB17A"
                  strokeWidth={2}
                />
              )}

              {/* Prediction Spline */}
              {predictionPath && (
                <path
                  d={predictionPath}
                  fill="none"
                  stroke="#8CC0EB"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                />
              )}

              {/* History Dots */}
              {chartPoints.map((pt, idx) => {
                const showDot = idx === historyPoints.length - 1 || idx === chartPoints.length - 1 || idx === 0;
                if (!showDot) return null;
                return (
                  <g key={idx}>
                    <circle
                      cx={toX(idx)}
                      cy={toY(pt.revenue)}
                      r={3}
                      fill={pt.isPrediction ? "#8CC0EB" : "#9AB17A"}
                      stroke="white"
                      strokeWidth={1.5}
                    />
                    <text
                      x={toX(idx)}
                      y={toY(pt.revenue) - 8}
                      textAnchor="middle"
                      fontSize={9}
                      fontWeight="bold"
                      fill="var(--sr-text-primary)"
                    >
                      {formatCurrency(pt.revenue)}
                    </text>
                  </g>
                );
              })}

              {/* X Axis Labels */}
              {chartPoints.map((pt, idx) => {
                const showLabel = idx === 0 || idx === historyPoints.length - 1 || idx === chartPoints.length - 1;
                if (!showLabel) return null;
                return (
                  <text
                    key={idx}
                    x={toX(idx)}
                    y={innerH + 16}
                    textAnchor="middle"
                    fontSize={9}
                    fill="var(--sr-text-muted)"
                  >
                    {pt.label}
                  </text>
                );
              })}
            </g>
          </svg>
        </div>

        {/* Shaded area legend */}
        <div className="flex items-center gap-4 text-[10px] font-bold text-zinc-400 mt-2 justify-end">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: "#9AB17A" }} />
            History
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm border border-dashed border-[#8CC0EB]" />
            Projection
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-2 rounded-xs opacity-20" style={{ backgroundColor: "#8CC0EB" }} />
            Confidence Interval
          </span>
        </div>
      </div>

      {/* Disclaimers notification */}
      <div className="p-3.5 border rounded-xl flex gap-2.5 items-start bg-amber-50/50 border-amber-200 dark:bg-amber-950/10 dark:border-amber-900/40 text-amber-800 dark:text-amber-300">
        <AlertCircle className="w-4.5 h-4.5 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-xs font-black uppercase tracking-wider">Disclaimer Context</p>
          <p className="text-xs font-semibold mt-0.5 leading-relaxed opacity-90">{FORECAST_DISCLAIMER}</p>
        </div>
      </div>
    </div>
  );
}
