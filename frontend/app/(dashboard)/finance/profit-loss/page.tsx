"use client";

import React, { useState, useEffect } from "react";
import { PageHeader, useToast } from "@/components/ui";
import { LocalFinanceRepository } from "@/lib/finance/finance-repository";
import { createFinanceEngine } from "@/lib/finance/finance-engine";
import type { ProfitAndLossReport } from "@/lib/finance/types";
import ProfitLossCard from "@/components/finance/ProfitLossCard";

const repository = new LocalFinanceRepository();
const engine = createFinanceEngine({ repository });

export default function ProfitLossPage() {
  const { toast } = useToast();
  const [report, setReport] = useState<ProfitAndLossReport | null>(null);
  const [loading, setLoading] = useState(true);

  const tenantId = typeof window !== "undefined" ? localStorage.getItem("auth_tenant") || "default" : "default";

  async function loadProfitLoss() {
    try {
      setLoading(true);
      const data = await engine.generateProfitAndLoss(tenantId);
      setReport(data);
    } catch {
      toast("Failed to load Profit & Loss statement.", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProfitLoss();
  }, []);

  if (loading || !report) {
    return <div className="p-6">Loading Profit & Loss statement...</div>;
  }

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="Profit & Loss Statement" subtitle="Income statement of sales revenues and operating expenses" />
      <ProfitLossCard report={report} />
    </div>
  );
}
