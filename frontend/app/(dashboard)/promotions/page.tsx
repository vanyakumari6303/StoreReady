"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Plus, Download, Upload, List, Calendar as CalendarIcon, ShieldAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { Promotion, IPromotionRepository, PromotionAnalyticsResult } from "@/lib/promotions/types";
import { LocalPromotionRepository } from "@/lib/promotions/promotion-repository";
import { createPromotionEngine } from "@/lib/promotions/promotion-engine";
import { useAuth } from "@/lib/auth/auth-context";
import { PageHeader, StatCard, useToast } from "@/components/ui";

import PromotionTable from "@/components/promotions/PromotionTable";
import PromotionFilters from "@/components/promotions/PromotionFilters";
import PromotionCalendar from "@/components/promotions/PromotionCalendar";
import PromotionInsights from "@/components/promotions/PromotionInsights";

export default function PromotionsPage() {
  const router = useRouter();
  const { tenantId } = useAuth();
  const { toast } = useToast();

  const repo = useMemo(() => new LocalPromotionRepository(), []);
  const engine = useMemo(() => createPromotionEngine(), []);
  const tid = tenantId ?? "default";

  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"list" | "calendar">("list");

  // Filters State
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  // Analytics State
  const [analytics, setAnalytics] = useState<PromotionAnalyticsResult | null>(null);

  const loadData = async () => {
    if (!tenantId) return;
    setLoading(true);
    try {
      const list = await repo.getAll(tid);
      setPromotions(list);

      // Fetch dynamic analytics
      const stats = await engine.calculateAnalytics("30d", tid);
      setAnalytics(stats);
    } catch (e) {
      console.error(e);
      toast("Failed to load campaigns list.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // Subscribe to repository updates
    const unsubscribe = repo.subscribe(() => {
      repo.getAll(tid).then(setPromotions);
      engine.calculateAnalytics("30d", tid).then(setAnalytics);
    });
    return () => unsubscribe();
  }, [tenantId]);

  const handleToggleStatus = async (id: string) => {
    try {
      await repo.toggleStatus(tid, id);
      toast("Promotion status updated successfully.", "success");
      loadData();
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to toggle status.", "error");
    }
  };

  const handleDuplicate = async (id: string) => {
    try {
      const cloned = await repo.duplicate(tid, id);
      toast(`Duplicated as "${cloned.name}"`, "success");
      loadData();
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to duplicate promotion.", "error");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await repo.delete(tid, id);
      toast("Promotion soft deleted (archived) successfully.", "success");
      loadData();
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to delete promotion.", "error");
    }
  };

  const handleExport = async () => {
    try {
      const data = await repo.exportJson(tid);
      const blob = new Blob([data], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `storeready_promotions_backup.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast("Promotions JSON backup file downloaded.", "success");
    } catch {
      toast("Failed to export promotions.", "error");
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const text = evt.target?.result as string;
        await repo.importJson(tid, text);
        toast("Promotions successfully imported from backup file!", "success");
        loadData();
      } catch (err: any) {
        toast(err.message || "Invalid backup schema formatting.", "error");
      }
    };
    reader.readAsText(file);
  };

  // Filtered promotions
  const filteredPromotions = useMemo(() => {
    return promotions.filter((p) => {
      // Status filter
      if (statusFilter !== "all" && p.status !== statusFilter) {
        return false;
      }
      // Type filter
      if (typeFilter !== "all" && p.type !== typeFilter) {
        return false;
      }
      // Search term
      const search = searchTerm.toLowerCase();
      return (
        p.name.toLowerCase().includes(search) ||
        p.category.toLowerCase().includes(search) ||
        (p.code || "").toLowerCase().includes(search)
      );
    });
  }, [promotions, searchTerm, statusFilter, typeFilter]);

  return (
    <div className="space-y-6">
      {/* Title block */}
      <PageHeader
        title="Campaigns & Promotions Dashboard"
        subtitle="Configure seasonal percentage discounts, product coupons, BOGO settings, and stack priorities."
        actions={
          <div className="flex gap-2.5">
            <button
              onClick={() => router.push("/promotions/create")}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#345C32] hover:bg-[#284926] text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" /> New Campaign
            </button>

            <button
              onClick={handleExport}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E4E8E3] bg-white text-xs font-bold text-[#345C32] hover:bg-[#F7F9F7] shadow-sm transition-all cursor-pointer"
              title="Backup JSON"
            >
              <Download className="w-3.5 h-3.5" /> Export
            </button>

            <label className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E4E8E3] bg-white text-xs font-bold text-[#345C32] hover:bg-[#F7F9F7] shadow-sm transition-all cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> Import
              <input type="file" onChange={handleImport} accept=".json" className="hidden" />
            </label>
          </div>
        }
      />

      {/* KPI Stats cards */}
      {analytics && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <StatCard label="Active Campaigns" value={analytics.kpis.activeCount} sub="Currently running" />
          <StatCard label="Scheduled Presets" value={analytics.kpis.scheduledCount} sub="Timing upcoming queue" color="#345C32" />
          <StatCard label="Expired / Archived" value={analytics.kpis.expiredCount} sub="History files" />
          <StatCard label="Total Redemptions" value={analytics.kpis.totalRedemptions} sub="Usage checkout counts" />
          <StatCard label="Discount Expenses" value={`₹${analytics.kpis.totalDiscount.toFixed(0)}`} sub="Influenced cost" color="var(--sr-error)" />
        </div>
      )}

      {/* Switch Layout View tabs */}
      <div className="flex items-center justify-between border-b pb-3 border-[#E4E8E3] text-xs font-bold text-[#5F6368]">
        <div className="flex gap-4">
          <button
            onClick={() => setViewMode("list")}
            className={`flex items-center gap-1 pb-1 border-b-2 ${
              viewMode === "list"
                ? "border-[#345C32] text-[#345C32]"
                : "border-transparent text-[#5F6368] hover:text-[#1E1E1E]"
            }`}
          >
            <List className="w-4 h-4" /> Listing view
          </button>
          <button
            onClick={() => setViewMode("calendar")}
            className={`flex items-center gap-1 pb-1 border-b-2 ${
              viewMode === "calendar"
                ? "border-[#345C32] text-[#345C32]"
                : "border-transparent text-[#5F6368] hover:text-[#1E1E1E]"
            }`}
          >
            <CalendarIcon className="w-4 h-4" /> Calendar view
          </button>
        </div>
      </div>

      {viewMode === "calendar" ? (
        <PromotionCalendar promotions={promotions} />
      ) : (
        <div className="space-y-4">
          <PromotionFilters
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            typeFilter={typeFilter}
            setTypeFilter={setTypeFilter}
          />
          {loading ? (
            <div className="text-center p-12 text-zinc-400">Syncing campaigns records...</div>
          ) : (
            <PromotionTable
              promotions={filteredPromotions}
              onToggleStatus={handleToggleStatus}
              onDuplicate={handleDuplicate}
              onDelete={handleDelete}
            />
          )}
        </div>
      )}

      {/* Analytics Insights */}
      {analytics && analytics.insights.length > 0 && (
        <PromotionInsights insights={analytics.insights} />
      )}
    </div>
  );
}
