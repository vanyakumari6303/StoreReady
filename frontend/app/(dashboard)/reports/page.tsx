"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import { PageHeader, StatCard, useToast } from "@/components/ui";
import { LocalReportingRepository } from "@/lib/reporting/reporting-repository";
import { createReportingEngine } from "@/lib/reporting/reporting-engine";
import type { DashboardSnapshot, DashboardFilters } from "@/lib/reporting/types";
import DateRangePicker from "@/components/reporting/DateRangePicker";
import FilterPanel from "@/components/reporting/FilterPanel";
import Link from "next/link";
import LoadingSpinner from "@/components/LoadingSpinner";
import dynamic from "next/dynamic";

// Dynamically import heavy reporting components
const ExecutiveDashboard = dynamic(() => import("@/components/reporting/ExecutiveDashboard"), { ssr: false, loading: () => <LoadingSpinner /> });

const repository = new LocalReportingRepository();
const engine = createReportingEngine({ repository });

export default function ReportsOverviewPage() {
  const { toast } = useToast();
  const [snapshot, setSnapshot] = useState<DashboardSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Scopes Filters
  const [filters, setFilters] = useState<DashboardFilters>({
    tenantId: "default",
    dateFrom: "2026-07-01",
    dateTo: "2026-07-02",
  });

  const tenantId = typeof window !== "undefined" ? localStorage.getItem("auth_tenant") || "default" : "default";

  const loadDashboardSummary = useCallback(async () => {
    try {
      setLoading(true);
      const res = await engine.getDashboardSummary(tenantId, "executive", filters);
      if (res.success && res.snapshot) {
        setSnapshot(res.snapshot);
      } else {
        toast(res.errors[0] || "Failed to compile dashboard reports.", "error");
      }
    } catch {
      toast("Error loading BI statistics.", "error");
    } finally {
      setLoading(false);
    }
  }, [tenantId, filters, toast]);

  useEffect(() => {
    loadDashboardSummary();
  }, [loadDashboardSummary]);

  function handleFilterChange(newFilters: DashboardFilters) {
    setFilters(newFilters);
  }

  const reportChannels = [
    { title: "Sales Analysis", desc: "Order frequencies and average order sizes", href: "/reports/sales", icon: "📈" },
    { title: "Inventory Turnover", desc: "Turnover velocities and dead stock counts", href: "/reports/inventory", icon: "📦" },
    { title: "Procurement Costs", desc: "Supplier performance index and outlays trends", href: "/reports/procurement", icon: "🚛" },
    { title: "CRM Metrics", desc: "Active customer counts, wallet spends, and tags", href: "/reports/crm", icon: "👥" },
    { title: "POS cash registers", desc: "Cashier billing performance shift details", href: "/reports/pos", icon: "🖥️" },
    { title: "Trial Balance GL", desc: "Aggregated general ledger ratios and cash sheet checks", href: "/reports/finance", icon: "⚖️" },
  ];

  if (loading || !snapshot) {
    return <div className="p-6">Compiling business intelligence dashboard...</div>;
  }

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="Business Intelligence & Reports Hub" subtitle="Executive KPI summaries and performance forecasts" />

      {/* Date and Outlets scope selectors */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <DateRangePicker
          startDate={filters.dateFrom}
          endDate={filters.dateTo}
          onChange={(start, end) => handleFilterChange({ ...filters, dateFrom: start, dateTo: end })}
        />
        <FilterPanel filters={filters} onChange={handleFilterChange} />
      </div>

      {/* Primary Executive Dashboard */}
      <ExecutiveDashboard data={snapshot.data as any} />

      {/* Sub Channels */}
      <div className="pt-4 border-t border-[#E4E8E3]">
        <h4 className="text-xs font-black text-[#5F6368] uppercase tracking-wider mb-4">Detailed Analytical Sub-Reports</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {reportChannels.map((c) => (
            <Link
              key={c.title}
              href={c.href}
              className="p-5 rounded-2xl border border-[#E4E8E3] bg-white hover:border-[#345C32] hover:shadow-md transition-all group"
            >
              <div className="text-2xl mb-2">{c.icon}</div>
              <h5 className="text-xs font-extrabold text-[#1E1E1E] group-hover:text-[#345C32] transition-colors">{c.title}</h5>
              <p className="text-[10px] text-[#5F6368] font-semibold mt-1 leading-relaxed">{c.desc}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
export { ReportsOverviewPage as ReportsDashboardHub };
