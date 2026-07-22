"use client";

import React from "react";
import { PageHeader, useToast } from "@/components/ui";
import ReconciliationPanel from "@/components/finance/ReconciliationPanel";

export default function ReconciliationPage() {
  const { toast } = useToast();

  function handleReconciliationMatch(count: number) {
    toast(`Successfully reconciled ${count} cash ledger record.`, "success");
  }

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="Bank Ledger Reconciliation" subtitle="Match physical statement line values to internal cash flows" />
      <ReconciliationPanel onReconcile={handleReconciliationMatch} />
    </div>
  );
}
