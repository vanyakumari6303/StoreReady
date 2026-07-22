"use client";

import React, { useState, useEffect } from "react";
import { PageHeader, useToast } from "@/components/ui";
import { LocalFinanceRepository } from "@/lib/finance/finance-repository";
import type { LedgerEntry, Account } from "@/lib/finance/types";
import LedgerTable from "@/components/finance/LedgerTable";

const repository = new LocalFinanceRepository();

export default function LedgerOverviewPage() {
  const { toast } = useToast();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState("acc_cash_register");
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const tenantId = typeof window !== "undefined" ? localStorage.getItem("auth_tenant") || "default" : "default";

  async function loadAccounts() {
    try {
      setLoading(true);
      const accList = await repository.getAccounts(tenantId);
      setAccounts(accList);
    } catch {
      toast("Failed to load accounts list.", "error");
    } finally {
      setLoading(false);
    }
  }

  async function loadLedgerEntries() {
    if (!selectedAccountId) return;
    try {
      const data = await repository.getLedgerEntries(tenantId, selectedAccountId);
      setEntries(data);
    } catch {
      toast("Failed to load ledger lines.", "error");
    }
  }

  useEffect(() => {
    loadAccounts();
  }, []);

  useEffect(() => {
    loadLedgerEntries();
  }, [selectedAccountId]);

  if (loading) {
    return <div className="p-6">Loading general ledger...</div>;
  }

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="General Ledger Sub-Accounts" subtitle="Running balances details by ledger account code" />

      {/* Account Code selector drop-down */}
      <div className="flex items-center gap-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 rounded-xl">
        <span className="text-xs text-zinc-400 font-bold uppercase">Filter Account:</span>
        <select
          value={selectedAccountId}
          onChange={(e) => setSelectedAccountId(e.target.value)}
          className="px-3 py-1.5 border border-zinc-200 rounded-lg text-xs"
        >
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.accountName} ({a.accountCode}) — Balance: ₹{a.balance.toLocaleString()}
            </option>
          ))}
        </select>
      </div>

      <LedgerTable entries={entries} />
    </div>
  );
}
