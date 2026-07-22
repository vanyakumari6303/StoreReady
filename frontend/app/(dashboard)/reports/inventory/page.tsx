"use client";

import React from "react";
import { PageHeader } from "@/components/ui";
import InventoryTrendChart from "@/components/reporting/InventoryTrendChart";
import LowStockWidget from "@/components/reporting/LowStockWidget";

export default function InventoryReportPage() {
  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="Inventory Turnovers Analysis" subtitle="Stock velocities and warning alerts" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <InventoryTrendChart />
        <LowStockWidget />
      </div>
    </div>
  );
}
