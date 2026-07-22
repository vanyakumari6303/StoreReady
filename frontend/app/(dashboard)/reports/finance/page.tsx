"use client";

import React from "react";
import { PageHeader } from "@/components/ui";
import ProfitChart from "@/components/reporting/ProfitChart";
import CashFlowChart from "@/components/reporting/CashFlowChart";

export default function FinanceReportPage() {
  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="Financial Ledger reports" subtitle="Profit margins and cash flow graphs" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ProfitChart />
        <CashFlowChart />
      </div>
    </div>
  );
}
