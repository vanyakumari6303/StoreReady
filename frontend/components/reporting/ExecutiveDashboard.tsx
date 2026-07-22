"use client";

import React, { useState } from "react";
import KPICard from "./KPICard";
import TopProductsTable from "./TopProductsTable";
import ForecastCard from "./ForecastCard";
import ExportDialog from "./ExportDialog";

interface Props {
  data: {
    health: { compositeHealthScore: number; revenueScore: number; marginScore: number; customerScore: number };
    revenue: number;
    ordersCount: number;
    margin: number;
  };
}

export default function ExecutiveDashboard({ data }: Props) {
  const [showExport, setShowExport] = useState(false);

  const mockForecast = {
    metricName: "Projected Sales Revenue",
    historicalValues: [100, 120, 110, 130, 125, 140],
    projectedValues: [145, 150, 155],
    trendDirection: "up" as const,
  };

  const mockExportRecords = [
    { Date: "2026-07-01", GrossRevenue: 12000, Profit: 3400 },
    { Date: "2026-07-02", GrossRevenue: 14500, Profit: 4100 },
  ];

  return (
    <div className="space-y-6 font-sans">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-extrabold text-zinc-800 dark:text-zinc-200">
          Executive business KPIs summary
        </h3>
        <button
          onClick={() => setShowExport(true)}
          className="px-3.5 py-2 bg-indigo-650 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700"
        >
          📤 Export Report
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KPICard title="Revenue" value={`₹${data.revenue.toLocaleString()}`} change="+12% vs last month" trend="up" />
        <KPICard title="Orders Processed" value={`${data.ordersCount}`} change="+8% vs last month" trend="up" />
        <KPICard title="Operating Margin" value={`${data.margin}%`} change="Stable at 28%" trend="flat" />
        <KPICard title="Overall Health Index" value={`${data.health.compositeHealthScore}/100`} change="Normalized scoring" trend="up" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ForecastCard forecast={mockForecast} />
        <TopProductsTable />
      </div>

      {showExport && (
        <ExportDialog data={mockExportRecords} onClose={() => setShowExport(false)} />
      )}
    </div>
  );
}
