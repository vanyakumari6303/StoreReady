"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PageHeader, StatCard, EmptyState, useToast, SectionCard } from "@/components/ui";
import { LocalProcurementRepository } from "@/lib/procurement/procurement-repository";
import { createProcurementEngine } from "@/lib/procurement/procurement-engine";
import { runProcurementBenchmark, type ProcurementBenchmarkReport } from "@/lib/procurement/engine/benchmark";
import type { EnterpriseSupplier, PurchaseOrder, GoodsReceiptNote } from "@/lib/procurement/types";
import Link from "next/link";

const repository = new LocalProcurementRepository();
const engine = createProcurementEngine({ repository });

export default function ProcurementDashboardPage() {
  const { toast } = useToast();
  const [suppliers, setSuppliers] = useState<EnterpriseSupplier[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [goodsReceipts, setGoodsReceipts] = useState<GoodsReceiptNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [benchReport, setBenchReport] = useState<ProcurementBenchmarkReport | null>(null);
  const [runningBench, setRunningBench] = useState(false);

  const tenantId = typeof window !== "undefined" ? localStorage.getItem("auth_tenant") || "default" : "default";

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [s, po, grn] = await Promise.all([
        repository.getAllSuppliers(tenantId),
        repository.getAllPurchaseOrders(tenantId),
        repository.getAllGoodsReceipts(tenantId),
      ]);
      setSuppliers(s);
      setPurchaseOrders(po);
      setGoodsReceipts(grn);
    } catch (e) {
      toast("Failed to load procurement data.", "error");
    } finally {
      setLoading(false);
    }
  }, [tenantId, toast]);

  useEffect(() => {
    loadData();
    const unsub = repository.subscribe(loadData);
    return unsub;
  }, [loadData]);

  function handleRunBenchmark() {
    setRunningBench(true);
    setTimeout(() => {
      try {
        const report = runProcurementBenchmark(1000, tenantId);
        setBenchReport(report);
        toast("Procurement performance benchmark finished.", "success");
      } catch {
        toast("Failed to run benchmark simulation.", "error");
      } finally {
        setRunningBench(false);
      }
    }, 100);
  }

  const activeSuppliers = suppliers.filter((s) => s.status === "active").length;
  const openPOs = purchaseOrders.filter((po) =>
    ["draft", "pending_approval", "approved", "sent", "partially_received"].includes(po.status)
  ).length;
  const totalSpend = purchaseOrders
    .filter((po) => po.status !== "draft" && po.status !== "cancelled")
    .reduce((sum, po) => sum + po.totalAmount, 0);
  const pendingApproval = purchaseOrders.filter((po) => po.status === "pending_approval").length;
  const completedGRNs = goodsReceipts.filter((g) => g.status === "completed").length;
  const delayedPOs = purchaseOrders.filter(
    (po) =>
      po.expectedDeliveryDate &&
      new Date(po.expectedDeliveryDate) < new Date() &&
      !["received", "closed", "cancelled"].includes(po.status)
  ).length;

  const navCards = [
    {
      title: "Suppliers",
      description: "Manage vendor relationships, ratings, and payment terms",
      href: "/procurement/suppliers",
      icon: "🏭",
      count: suppliers.length,
    },
    {
      title: "Purchase Orders",
      description: "Create, approve, and track purchase orders",
      href: "/procurement/purchase-orders",
      icon: "📋",
      count: purchaseOrders.length,
    },
    {
      title: "Goods Receipts",
      description: "Record deliveries and update inventory",
      href: "/procurement/goods-receipts",
      icon: "📦",
      count: goodsReceipts.length,
    },
    {
      title: "Analytics",
      description: "Supplier KPIs, spend analysis, and performance",
      href: "/procurement/analytics",
      icon: "📊",
      count: null,
    },
  ];

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <PageHeader title="Procurement" subtitle="Loading procurement data..." />
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-zinc-100 dark:bg-zinc-800 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader
        title="Procurement & Supplier Management"
        subtitle="Manage suppliers, purchase orders, goods receipts, and procurement analytics"
      />

      {/* KPI Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard title="Active Suppliers" value={activeSuppliers} icon="🏭" color="emerald" />
        <StatCard title="Open POs" value={openPOs} icon="📋" color="blue" />
        <StatCard
          title="Total Spend"
          value={`₹${(totalSpend / 1000).toFixed(1)}K`}
          icon="💰"
          color="indigo"
        />
        <StatCard title="Pending Approval" value={pendingApproval} icon="⏳" color="amber" />
        <StatCard title="Completed GRNs" value={completedGRNs} icon="✅" color="green" />
        <StatCard title="Delayed POs" value={delayedPOs} icon="⚠️" color="red" />
      </div>

      {/* Navigation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {navCards.map((card) => (
          <Link
            key={card.title}
            href={card.href}
            className="group p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-lg hover:shadow-indigo-500/5 transition-all duration-200"
          >
            <div className="flex items-start justify-between mb-3">
              <span className="text-2xl">{card.icon}</span>
              {card.count !== null && (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500">
                  {card.count}
                </span>
              )}
            </div>
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
              {card.title}
            </h3>
            <p className="text-xs text-zinc-400 mt-1">{card.description}</p>
          </Link>
        ))}
      </div>

      {/* Recent POs */}
      {purchaseOrders.length > 0 && (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
          <div className="px-5 py-4 border-b border-zinc-100 dark:border-zinc-800">
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Recent Purchase Orders</h3>
          </div>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {purchaseOrders.slice(0, 5).map((po) => (
              <div key={po.id} className="px-5 py-3 flex items-center justify-between">
                <div>
                  <span className="font-mono text-sm font-semibold text-indigo-600 dark:text-indigo-400">{po.poNumber}</span>
                  <span className="text-xs text-zinc-400 ml-2">{po.supplierName}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">
                    ₹{po.totalAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Benchmark section */}
      <SectionCard title="Performance Benchmarking Playground">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-zinc-500">
              Run simulated stress testing of the client-side repository and engine matching layers. Generates 50 suppliers and 1,000 purchase orders.
            </p>
            {benchReport && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-3 bg-zinc-50 dark:bg-zinc-800/40 p-4 rounded-xl text-xs">
                <div><span className="text-zinc-400">Total Duration:</span> <strong className="text-zinc-700 dark:text-zinc-200">{benchReport.totalDurationMs} ms</strong></div>
                <div><span className="text-zinc-400">Avg Latency/PO:</span> <strong className="text-zinc-700 dark:text-zinc-200">{benchReport.averageLatencyMs} ms</strong></div>
                <div><span className="text-zinc-400">Calculations:</span> <strong className="text-zinc-700 dark:text-zinc-200">{benchReport.calculationsPerformed} Runs</strong></div>
                <div><span className="text-zinc-400">Suppliers:</span> <strong className="text-zinc-700 dark:text-zinc-200">{benchReport.suppliersGenerated} Generated</strong></div>
              </div>
            )}
          </div>
          <button
            onClick={handleRunBenchmark}
            disabled={runningBench}
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-indigo-650 hover:bg-indigo-750 text-white disabled:opacity-50"
          >
            {runningBench ? "Executing..." : "Run Performance Stress Test"}
          </button>
        </div>
      </SectionCard>

      {/* Empty state */}
      {suppliers.length === 0 && purchaseOrders.length === 0 && (
        <EmptyState
          title="Get Started with Procurement"
          description="Add your first supplier and create a purchase order to begin tracking your procurement workflow."
          icon="📦"
        />
      )}
    </div>
  );
}
