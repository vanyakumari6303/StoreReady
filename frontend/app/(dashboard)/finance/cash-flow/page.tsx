"use client";

import React, { useState, useEffect } from "react";
import { PageHeader, useToast } from "@/components/ui";
import { LocalFinanceRepository } from "@/lib/finance/finance-repository";
import { createFinanceEngine } from "@/lib/finance/finance-engine";
import type { CashFlowStatement } from "@/lib/finance/types";
import CashFlowCard from "@/components/finance/CashFlowCard";

const repository = new LocalFinanceRepository();
const engine = createFinanceEngine({ repository });

export default function CashFlowPage() {
  const { toast } = useToast();
  const [cashFlow, setCashFlow] = useState<CashFlowStatement | null>(null);
  const [loading, setLoading] = useState(true);

  const tenantId = typeof window !== "undefined" ? localStorage.getItem("auth_tenant") || "default" : "default";

  async function loadCashFlow() {
    try {
      setLoading(true);
      const data = await engine.generateCashFlow(tenantId);
      setCashFlow(data);
    } catch {
      toast("Failed to load Cash Flow statement.", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCashFlow();
  }, []);

  if (loading || !cashFlow) {
    return <div className="p-6">Loading Cash Flow statement...</div>;
  }

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="Company Cash Flow Statement" subtitle="Aggregated operating inflows and investing outlays details" />
      <CashFlowCard cashFlow={cashFlow} />
    </div>
  );
}
