"use client";

import React from "react";
import { PageHeader } from "@/components/ui";
import CustomerGrowthChart from "@/components/reporting/CustomerGrowthChart";
import TopCustomersTable from "@/components/reporting/TopCustomersTable";

export default function CrmReportPage() {
  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="Customer Growth & CRM analysis" subtitle="Growth lines and highest LTV buyers rankings" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <CustomerGrowthChart />
        <TopCustomersTable />
      </div>
    </div>
  );
}
