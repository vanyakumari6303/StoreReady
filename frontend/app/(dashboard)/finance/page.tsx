"use client";

import React, { useState, useEffect } from "react";
import { PageHeader, StatCard, useToast } from "@/components/ui";
import { LocalFinanceRepository } from "@/lib/finance/finance-repository";
import { createFinanceEngine } from "@/lib/finance/finance-engine";
import type { FinancialPeriod, TrialBalance } from "@/lib/finance/types";
import Link from "next/link";

const repository = new LocalFinanceRepository();
const engine = createFinanceEngine({ repository });

export default function FinanceOverviewPage() {
  const { toast } = useToast();
  const [period, setPeriod] = useState<FinancialPeriod | null>(null);
  const [loading, setLoading] = useState(true);
  const [trial, setTrial] = useState<TrialBalance | null>(null);

  const tenantId = typeof window !== "undefined" ? localStorage.getItem("auth_tenant") || "default" : "default";

  async function loadPeriod() {
    try {
      setLoading(true);
      const active = await repository.getActivePeriod(tenantId);
      setPeriod(active);
      const balance = await engine.generateTrialBalance(tenantId);
      setTrial(balance);
    } catch {
      toast("Failed to load Finance period.", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPeriod();
    const unsub = repository.subscribe(loadPeriod);
    return unsub;
  }, []);

  async function handleOpenPeriod() {
    try {
      const newPeriod: FinancialPeriod = {
        id: `per_${Date.now()}`,
        tenantId,
        periodCode: "2026-Q3",
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
        status: "open",
      };
      await repository.savePeriod(tenantId, newPeriod);
      toast("Financial period opened successfully.", "success");
    } catch {
      toast("Failed to open period.", "error");
    }
  }

  async function handleLockPeriod() {
    if (!period) return;
    try {
      const locked = { ...period, status: "locked" as const };
      await repository.savePeriod(tenantId, locked);
      toast("Financial period locked successfully.", "success");
    } catch {
      toast("Failed to lock period.", "error");
    }
  }

  const subPages = [
    { title: "Chart of Accounts", desc: "Configure Asset, Liability, Equity ledger items", href: "/finance/accounts", icon: "📊" },
    { title: "Journal Entries", desc: "Draft and post balanced double-entry journals", href: "/finance/journal", icon: "📓" },
    { title: "General Ledger", desc: "T-account transactions listings and balances after postings", href: "/finance/ledger", icon: "📋" },
    { title: "Trial Balance", desc: "Verify that total Debits equal total Credits", href: "/finance/trial-balance", icon: "✓" },
    { title: "Balance Sheet", desc: "Verify Assets = Liabilities + Equity balances", href: "/finance/balance-sheet", icon: "⚖️" },
    { title: "Profit & Loss", desc: "Income Statement: Revenues, COGS, and Net Income", href: "/finance/profit-loss", icon: "📈" },
    { title: "Cash Flow", desc: "Reconcile Operating, Investing, and Financing flows", href: "/finance/cash-flow", icon: "💸" },
    { title: "Statement Reconciliation", desc: "Match internal registers to bank statements", href: "/finance/reconciliation", icon: "🤝" },
    { title: "Financial Analytics", desc: "Liquidity ratios and profit margin calculations", href: "/finance/analytics", icon: "📊" },
  ];

  if (loading) {
    return <div className="p-6">Loading Finance subsystem...</div>;
  }

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="Finance & Accounting Ledger" subtitle="General Ledger bookkeeping source of truth" />

      {/* Period Locking control */}
      <div className="p-5 rounded-2xl border border-[#E4E8E3] bg-white flex items-center justify-between shadow-sm">
        <div>
          <h3 className="text-sm font-extrabold text-[#1E1E1E]">
            {period ? `Active Accounting Period: ${period.periodCode}` : "Period Closed/Locked"}
          </h3>
          <p className="text-xs text-[#5F6368] font-semibold mt-1">
            {period ? `Accounting journals allowed. Current status: ${period.status.toUpperCase()}` : "Open financial quarter to accept journal entries."}
          </p>
        </div>
        <div>
          {period ? (
            <button
              onClick={handleLockPeriod}
              className="px-4 py-2.5 bg-[#F7F9F7] border border-[#E4E8E3] text-[#1E1E1E] rounded-xl text-xs font-bold hover:bg-zinc-100 transition-all cursor-pointer"
            >
              Lock Fiscal Period (Safeguard journals)
            </button>
          ) : (
            <button
              onClick={handleOpenPeriod}
              className="px-4 py-2.5 bg-[#345C32] hover:bg-[#284926] text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer"
            >
              Open 2026-Q3 Quarter Period
            </button>
          )}
        </div>
      </div>

      {trial && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <StatCard title="Total Debit Balance" value={`₹${trial.totalDebit.toLocaleString()}`} icon="Dr" color="#345C32" />
          <StatCard title="Total Credit Balance" value={`₹${trial.totalCredit.toLocaleString()}`} icon="Cr" color="#345C32" />
        </div>
      )}

      {/* Grid mapping Subpages links */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {subPages.map((p) => (
          <Link
            key={p.title}
            href={p.href}
            className="p-5 rounded-2xl border border-[#E4E8E3] bg-white hover:border-[#345C32] hover:shadow-md transition-all group"
          >
            <div className="text-2xl mb-2">{p.icon}</div>
            <h4 className="text-sm font-extrabold text-[#1E1E1E] group-hover:text-[#345C32] transition-colors">{p.title}</h4>
            <p className="text-xs text-[#5F6368] font-semibold mt-1 leading-relaxed">{p.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
