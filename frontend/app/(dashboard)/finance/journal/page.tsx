"use client";

import React, { useState, useEffect } from "react";
import { PageHeader, useToast } from "@/components/ui";
import { LocalFinanceRepository } from "@/lib/finance/finance-repository";
import type { JournalEntry } from "@/lib/finance/types";
import JournalTable from "@/components/finance/JournalTable";

const repository = new LocalFinanceRepository();

export default function JournalPage() {
  const { toast } = useToast();
  const [journals, setJournals] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const tenantId = typeof window !== "undefined" ? localStorage.getItem("auth_tenant") || "default" : "default";

  async function loadJournals() {
    try {
      setLoading(true);
      const data = await repository.getAllJournals(tenantId);
      setJournals(data);
    } catch {
      toast("Failed to load journal list.", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadJournals();
  }, []);

  if (loading) {
    return <div className="p-6">Loading journals...</div>;
  }

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="Journal Entries Ledger" subtitle={`${journals.length} double-entry journals posted`} />
      <JournalTable journals={journals} />
    </div>
  );
}
