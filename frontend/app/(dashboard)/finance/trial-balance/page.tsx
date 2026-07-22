"use client";

import React, { useState, useEffect } from "react";
import { PageHeader, useToast } from "@/components/ui";
import { LocalFinanceRepository } from "@/lib/finance/finance-repository";
import { createFinanceEngine } from "@/lib/finance/finance-engine";
import type { TrialBalance } from "@/lib/finance/types";
import TrialBalanceCard from "@/components/finance/TrialBalanceCard";

const repository = new LocalFinanceRepository();
const engine = createFinanceEngine({ repository });

export default function TrialBalancePage() {
  const { toast } = useToast();
  const [trial, setTrial] = useState<TrialBalance | null>(null);
  const [loading, setLoading] = useState(true);

  const tenantId = typeof window !== "undefined" ? localStorage.getItem("auth_tenant") || "default" : "default";

  async function loadTrialBalance() {
    try {
      setLoading(true);
      const data = await engine.generateTrialBalance(tenantId);
      setTrial(data);
    } catch {
      toast("Failed to load Trial Balance.", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTrialBalance();
  }, []);

  if (loading || !trial) {
    return <div className="p-6">Loading Trial Balance...</div>;
  }

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="Trial Balance Verification Ledger" subtitle="General audit checks: Debits must match Credits sums" />
      <TrialBalanceCard trialBalance={trial} />
    </div>
  );
}
