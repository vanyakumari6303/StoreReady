"use client";

import React, { useState, useEffect } from "react";
import { PageHeader, useToast } from "@/components/ui";
import { LocalFinanceRepository } from "@/lib/finance/finance-repository";
import { createFinanceEngine } from "@/lib/finance/finance-engine";
import type { BalanceSheet } from "@/lib/finance/types";
import BalanceSheetCard from "@/components/finance/BalanceSheetCard";

const repository = new LocalFinanceRepository();
const engine = createFinanceEngine({ repository });

export default function BalanceSheetPage() {
  const { toast } = useToast();
  const [sheet, setSheet] = useState<BalanceSheet | null>(null);
  const [loading, setLoading] = useState(true);

  const tenantId = typeof window !== "undefined" ? localStorage.getItem("auth_tenant") || "default" : "default";

  async function loadBalanceSheet() {
    try {
      setLoading(true);
      const data = await engine.generateBalanceSheet(tenantId);
      setSheet(data);
    } catch {
      toast("Failed to load Balance Sheet.", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBalanceSheet();
  }, []);

  if (loading || !sheet) {
    return <div className="p-6">Loading Balance Sheet...</div>;
  }

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="Company Balance Sheet Statement" subtitle="Financial statement of assets, liabilities, and equity capital values" />
      <BalanceSheetCard sheet={sheet} />
    </div>
  );
}
