"use client";

import React, { useState, useEffect } from "react";
import { PageHeader, StatCard, useToast } from "@/components/ui";
import { LocalProcurementRepository } from "@/lib/procurement/procurement-repository";
import { createProcurementEngine } from "@/lib/procurement/procurement-engine";
import type {
  ProcurementAnalyticsResult,
  ProcurementTimeRange,
  ThreeWayMatchResult,
  PurchaseOrder,
  GoodsReceiptNote,
  SupplierInvoice,
} from "@/lib/procurement/types";
import ProcurementAnalytics from "@/components/procurement/ProcurementAnalytics";
import SupplierAnalytics from "@/components/procurement/SupplierAnalytics";
import InvoiceMatchingView from "@/components/procurement/InvoiceMatchingView";

const repository = new LocalProcurementRepository();
const engine = createProcurementEngine({ repository });

export default function ProcurementAnalyticsPage() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<"spend" | "suppliers" | "matching">("spend");
  const [analytics, setAnalytics] = useState<ProcurementAnalyticsResult | null>(null);
  const [timeRange, setTimeRange] = useState<ProcurementTimeRange>("30d");
  const [matches, setMatches] = useState<ThreeWayMatchResult[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [goodsReceipts, setGoodsReceipts] = useState<GoodsReceiptNote[]>([]);
  const [invoices, setInvoices] = useState<SupplierInvoice[]>([]);
  const [loading, setLoading] = useState(true);

  const tenantId = typeof window !== "undefined" ? localStorage.getItem("auth_tenant") || "default" : "default";

  useEffect(() => {
    loadData();
  }, [timeRange]);

  async function loadData() {
    try {
      setLoading(true);
      const [analyticsData, m, po, grn, inv] = await Promise.all([
        engine.calculateAnalytics(tenantId, timeRange),
        repository.getAllMatchResults(tenantId),
        repository.getAllPurchaseOrders(tenantId),
        repository.getAllGoodsReceipts(tenantId),
        repository.getAllInvoices(tenantId),
      ]);
      setAnalytics(analyticsData);
      setMatches(m);
      setPurchaseOrders(po);
      setGoodsReceipts(grn);
      setInvoices(inv);
    } catch {
      toast("Failed to load analytics data.", "error");
    } finally {
      setLoading(false);
    }
  }

  async function handleTriggerMatch(poId: string, grnId: string, invoiceId: string) {
    try {
      const matchResult = await engine.executeThreeWayMatch(tenantId, poId, grnId, invoiceId);
      toast(`Match audit completed. Status: ${matchResult.status}`, "success");
      loadData();
    } catch {
      toast("Failed to run matching audit.", "error");
    }
  }

  if (loading || !analytics) {
    return (
      <div className="p-6 space-y-6">
        <PageHeader title="Procurement Intelligence" subtitle="Loading analytics..." />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-zinc-100 dark:bg-zinc-800 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const { kpis } = analytics;

  return (
    <div className="p-6 space-y-6 font-sans">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <PageHeader
          title="Procurement Intelligence"
          subtitle="Spend analysis, supplier KPIs, and three-way matching audit ledger"
        />
        <div className="flex items-center gap-3">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value as ProcurementTimeRange)}
            className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm focus:outline-none"
          >
            <option value="today">Today</option>
            <option value="7d">7 Days</option>
            <option value="30d">30 Days</option>
            <option value="90d">90 Days</option>
            <option value="quarter">This Quarter</option>
            <option value="year">This Year</option>
            <option value="allTime">All Time</option>
          </select>
        </div>
      </div>

      {/* Tabs Menu */}
      <div className="flex border-b border-zinc-200 dark:border-zinc-800">
        <button
          onClick={() => setActiveTab("spend")}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-all ${
            activeTab === "spend"
              ? "border-indigo-600 text-indigo-650 dark:text-indigo-400"
              : "border-transparent text-zinc-500 hover:text-zinc-700"
          }`}
        >
          📊 Spend Analytics
        </button>
        <button
          onClick={() => setActiveTab("suppliers")}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-all ${
            activeTab === "suppliers"
              ? "border-indigo-600 text-indigo-650 dark:text-indigo-400"
              : "border-transparent text-zinc-500 hover:text-zinc-700"
          }`}
        >
          🏭 Supplier Scorecards
        </button>
        <button
          onClick={() => setActiveTab("matching")}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-all ${
            activeTab === "matching"
              ? "border-indigo-600 text-indigo-650 dark:text-indigo-400"
              : "border-transparent text-zinc-500 hover:text-zinc-700"
          }`}
        >
          🛡️ Three-Way Match Audit
        </button>
      </div>

      {/* KPI Overviews (always visible at top of tabs for consistent alignment) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Active Suppliers" value={kpis.activeSuppliers} icon="🏭" color="emerald" />
        <StatCard title="Total POs" value={kpis.totalPOs} icon="📋" color="blue" />
        <StatCard title="Total Spend" value={`₹${(kpis.totalSpend / 1000).toFixed(1)}K`} icon="💰" color="indigo" />
        <StatCard title="Savings Generated" value={`₹${(kpis.costSavings / 1000).toFixed(1)}K`} icon="💎" color="emerald" />
      </div>

      {/* Render Active Tab */}
      <div className="mt-4">
        {activeTab === "spend" && <ProcurementAnalytics analytics={analytics} />}
        {activeTab === "suppliers" && <SupplierAnalytics kpis={analytics.topSuppliers} />}
        {activeTab === "matching" && (
          <InvoiceMatchingView
            matches={matches}
            purchaseOrders={purchaseOrders}
            goodsReceipts={goodsReceipts}
            invoices={invoices}
            onTriggerMatch={handleTriggerMatch}
          />
        )}
      </div>
    </div>
  );
}
