"use client";

import React, { useState, useEffect } from "react";
import { PageHeader, useToast } from "@/components/ui";
import { LocalFinanceRepository } from "@/lib/finance/finance-repository";
import type { Account } from "@/lib/finance/types";
import AccountCard from "@/components/finance/AccountCard";

const repository = new LocalFinanceRepository();

export default function AccountsPage() {
  const { toast } = useToast();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);

  const tenantId = typeof window !== "undefined" ? localStorage.getItem("auth_tenant") || "default" : "default";

  async function loadAccounts() {
    try {
      setLoading(true);
      const data = await repository.getAccounts(tenantId);
      setAccounts(data);
    } catch {
      toast("Failed to load Chart of Accounts.", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAccounts();
  }, []);

  if (loading) {
    return <div className="p-6">Loading Chart of Accounts...</div>;
  }

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="Chart of Accounts Matrix" subtitle={`${accounts.length} GL Accounts configured`} />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {accounts.map((a) => (
          <AccountCard key={a.id} account={a} />
        ))}
      </div>
    </div>
  );
}
