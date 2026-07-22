"use client";

import React from "react";
import { PageHeader } from "@/components/ui";
import RevenueChart from "@/components/reporting/RevenueChart";

export default function SalesReportPage() {
  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="Sales Analytical Report" subtitle="Monthly revenue trend graphs" />
      <RevenueChart />
    </div>
  );
}
