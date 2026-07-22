"use client";

import React from "react";
import { PageHeader } from "@/components/ui";
import PurchaseTrendChart from "@/components/reporting/PurchaseTrendChart";

export default function ProcurementReportPage() {
  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="Supplier Procurement Costs" subtitle="Quarterly outlays analysis" />
      <PurchaseTrendChart />
    </div>
  );
}
