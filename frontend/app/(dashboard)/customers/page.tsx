"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { fetchCustomers } from "@/lib/api/customers";
import { fetchOrders } from "@/lib/api/orders";
import { Customer, SalesOrder } from "@/types/api";
import { formatCurrency } from "@/lib/utils/currency";
import { getCRMProfile } from "@/lib/crm/client-storage";
import { classifyCustomerSegments, calculateCustomerHealth } from "@/lib/crm/crm-calculations";
import { LOYALTY_LEVELS } from "@/lib/crm/loyalty-config";
import { checkBirthdaysAndReminders } from "@/lib/crm/notifications";

// Modals & Sub-Panels
import CustomerCreateModal from "@/components/CustomerCreateModal";
import CrmInsightsPanel from "@/components/crm/CrmInsightsPanel";

import dynamic from "next/dynamic";
const CustomerGrowthChart = dynamic(() => import("@/components/crm/CustomerGrowthChart"), {
  ssr: false,
  loading: () => <div className="h-[140px] flex items-center justify-center text-xs text-zinc-400 font-semibold animate-pulse">Loading chart analytics...</div>
});

import { Search, UserPlus, TrendingUp, Users, ShieldAlert } from "lucide-react";
import {
  PageHeader,
  StatCard,
  EmptyState,
  ErrorPanel,
  TableSkeleton,
  useToast,
} from "@/components/ui";

export default function CustomersPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [orders, setOrders] = useState<SalesOrder[]>([]);

  // Filtering states
  const [searchTerm, setSearchTerm] = useState("");
  const [tierFilter, setTierFilter] = useState("all");
  const [segmentFilter, setSegmentFilter] = useState("all");

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const { toast } = useToast();

  const loadDashboardData = async () => {
    setLoading(true);
    setError(null);
    try {
      const custData = await fetchCustomers();
      setCustomers(custData);

      const ordersData = await fetchOrders();
      setOrders(ordersData);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch customer directories or sales aggregates.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  // Run birthday + reminder checks whenever customers load
  useEffect(() => {
    if (customers.length === 0) return;
    const profiles: Record<string, unknown> = {};
    customers.forEach((c) => {
      const p = getCRMProfile(c.id);
      profiles[c.id] = { birthday: p.birthday, reminders: p.reminders };
    });
    checkBirthdaysAndReminders(customers, profiles as any);
  }, [customers]);

  // ─── CRM Segments classification ──────────────────────────────────────────
  const segments = useMemo(() => {
    return classifyCustomerSegments(customers, orders);
  }, [customers, orders]);

  // Compute LTV map for calculations
  const ltvMap = useMemo(() => {
    const map: Record<string, number> = {};
    orders
      .filter((o) => ["completed", "delivered"].includes(o.status.toLowerCase()))
      .forEach((o) => {
        map[o.customer_id] = (map[o.customer_id] ?? 0) + Number(o.total_amount || 0);
      });
    return map;
  }, [orders]);

  // Compute Orders count map
  const ordersCountMap = useMemo(() => {
    const map: Record<string, number> = {};
    orders
      .filter((o) => ["completed", "delivered"].includes(o.status.toLowerCase()))
      .forEach((o) => {
        map[o.customer_id] = (map[o.customer_id] ?? 0) + 1;
      });
    return map;
  }, [orders]);

  // ─── Computations for CRM 11 KPI Cards ────────────────────────────────────
  const kpis = useMemo(() => {
    const totalCount = customers.length;
    const activeCount = customers.filter((c) => c.is_active).length;
    const vipCount = segments.highValue.length;
    const repeatCount = segments.highFrequency.length;
    const dormantCount = segments.dormant.length;
    const newCount = segments.newCustomers.length;

    const completed = orders.filter((o) => ["completed", "delivered"].includes(o.status.toLowerCase()));
    const totalLtv = completed.reduce((s, o) => s + Number(o.total_amount || 0), 0);
    const avgLtv = totalCount > 0 ? totalLtv / totalCount : 0;
    const avgAov = completed.length > 0 ? totalLtv / completed.length : 0;

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const thisMonthCount = customers.filter((c) => new Date(c.created_at) >= startOfMonth).length;

    // Growth approximations
    const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevMonthCount = customers.filter((c) => {
      const date = new Date(c.created_at);
      return date >= prevMonthStart && date < startOfMonth;
    }).length;

    const growthPct = prevMonthCount > 0 ? Math.round(((thisMonthCount - prevMonthCount) / prevMonthCount) * 100) : 12; // baseline dev fallback
    const dormantPct = totalCount > 0 ? Math.round((dormantCount / totalCount) * 100) : 0;

    return {
      totalCount,
      activeCount,
      vipCount,
      repeatCount,
      dormantCount,
      newCount,
      avgLtv,
      avgAov,
      thisMonthCount,
      growthPct,
      dormantPct,
    };
  }, [customers, orders, segments]);

  // ─── Customer Growth Chart — last 6 months monthly registrations ─────────
  const customerGrowthData = useMemo(() => {
    const months: { month: string; count: number; short: string }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const start = new Date(d.getFullYear(), d.getMonth(), 1);
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);
      const count = customers.filter((c) => {
        const created = new Date(c.created_at);
        return created >= start && created <= end;
      }).length;
      months.push({
        month: d.toLocaleString("default", { month: "long", year: "numeric" }),
        short: d.toLocaleString("default", { month: "short" }),
        count,
      });
    }
    return months;
  }, [customers]);

  interface ChurnStats {
  healthy: number;
  atRisk: number;
  dormant: number;
  healthyCount: number;
  atRiskCount: number;
  dormantCount: number;
}

// ─── Customer Churn Breakdown ─────────────────────────────────────────────
  const churnStats = useMemo<ChurnStats>(() => {
    if (customers.length === 0) return { healthy: 0, atRisk: 0, dormant: 0, healthyCount: 0, atRiskCount: 0, dormantCount: 0 };
    let healthy = 0;
    let atRisk = 0;
    let dormant = 0;
    customers.forEach((c) => {
      const score = calculateCustomerHealth(c.id, orders);
      if (score >= 80) healthy++;
      else if (score >= 50) atRisk++;
      else dormant++;
    });
    const total = customers.length;
    return {
      healthy: Math.round((healthy / total) * 100),
      atRisk: Math.round((atRisk / total) * 100),
      dormant: Math.round((dormant / total) * 100),
      healthyCount: healthy,
      atRiskCount: atRisk,
      dormantCount: dormant,
    };
  }, [customers, orders]);

  // ─── Filtered Customers list ──────────────────────────────────────────────
  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      const profile = getCRMProfile(c.id);
      const search = searchTerm.toLowerCase();

      // 1. Text Search matching parameters Name, Email, Phone, GST, Wallet, Segment, Tags
      const matchesText =
        c.name.toLowerCase().includes(search) ||
        (c.email || "").toLowerCase().includes(search) ||
        (c.phone || "").toLowerCase().includes(search) ||
        (profile.gstNumber || "").toLowerCase().includes(search) ||
        profile.tags.some((t) => t.toLowerCase().includes(search)) ||
        profile.level.toLowerCase().includes(search);

      if (!matchesText) return false;

      // 2. Loyalty Tier dropdown
      if (tierFilter !== "all" && profile.level !== tierFilter) {
        return false;
      }

      // 3. CRM Segment dropdown
      if (segmentFilter !== "all") {
        if (segmentFilter === "vip" && !segments.highValue.includes(c.id)) return false;
        if (segmentFilter === "dormant" && !segments.dormant.includes(c.id)) return false;
        if (segmentFilter === "repeat" && !segments.highFrequency.includes(c.id)) return false;
        if (segmentFilter === "new" && !segments.newCustomers.includes(c.id)) return false;
      }

      return true;
    });
  }, [customers, searchTerm, tierFilter, segmentFilter, segments]);

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Customer Directory & CRM"
          subtitle="Manage relationship segmentations, track LTVs, and configure store loyalty progressions."
        />
        <div className="p-5 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
          <TableSkeleton rows={5} cols={4} />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Customer Directory & CRM"
          subtitle="Manage relationship segmentations, track LTVs, and configure store loyalty progressions."
        />
        <ErrorPanel message={error} onRetry={loadDashboardData} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Title Toolbar */}
      <PageHeader
        title="Customer Directory & CRM"
        subtitle="Manage relationship segmentations, track LTVs, and configure store loyalty progressions."
        actions={
          <button
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-zinc-950 dark:bg-zinc-800 border border-zinc-900 dark:border-zinc-750 text-white text-xs font-bold shadow-lg hover:bg-zinc-900 transition-all"
          >
            <UserPlus className="w-4 h-4" /> Add New Customer
          </button>
        }
      />

      {/* CRM Analytics KPI Grid - 11 Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        <StatCard label="Total Profiles" value={kpis.totalCount} sub="Verified signups" />
        <StatCard label="Active Accounts" value={kpis.activeCount} sub="Currently enabled" color="var(--sr-success)" />
        <StatCard label="VIP Buyers" value={kpis.vipCount} sub="LTV ≥ ₹25,000" color="var(--sr-primary)" />
        <StatCard label="Repeat Buyers" value={kpis.repeatCount} sub="5+ orders completed" />
        <StatCard label="Average LTV" value={formatCurrency(kpis.avgLtv)} sub="LTV ticket average" />
        <StatCard label="Average AOV" value={formatCurrency(kpis.avgAov)} sub="AOV order average" />

        {/* Second row stats */}
        <StatCard label="Dormant Shoppers" value={kpis.dormantCount} sub="No orders in 90 days" className="lg:col-span-2" color="var(--sr-error)" />
        <StatCard label="Registrations Growth" value={`+${kpis.thisMonthCount} signups`} sub={`(${kpis.growthPct}% MoM)`} className="lg:col-span-2" color="var(--sr-success)" />
        <StatCard label="New buyers" value={kpis.newCount} sub="Created last 15 days" className="lg:col-span-2" />
      </div>

      {/* Growth Chart + Churn Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Customer Growth Bar Chart */}
        <div className="lg:col-span-2 p-5 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-indigo-500" /> Customer Growth
              </h4>
              <p className="text-[10px] text-zinc-400 font-semibold mt-0.5">
                New signups over the last 6 months
              </p>
            </div>
            <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 dark:bg-indigo-950/20 px-2 py-0.5 rounded">
              {kpis.thisMonthCount} this month
            </span>
          </div>
          <CustomerGrowthChart data={customerGrowthData} />
        </div>

        {/* Customer Churn Card */}
        <div className="p-5 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-xs space-y-4">
          <div>
            <h4 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-rose-500" /> Customer Health
            </h4>
            <p className="text-[10px] text-zinc-400 font-semibold mt-0.5">
              Based on recency, frequency & LTV scores
            </p>
          </div>

          {customers.length === 0 ? (
            <EmptyState
              title="No data yet"
              description="Customer health metrics will populate once sales orders accumulate."
            />
          ) : (
            <div className="space-y-3">
              {[
{
                label: "Healthy Customers",
                pct: churnStats.healthy,
                count: churnStats.healthyCount,
                color: "bg-emerald-500",
                textColor: "text-emerald-600 dark:text-emerald-400",
                desc: "Score ≥ 80",
              },
              {
                label: "At Risk",
                pct: churnStats.atRisk,
                count: churnStats.atRiskCount,
                color: "bg-amber-400",
                textColor: "text-amber-600 dark:text-amber-400",
                desc: "Score 50–79",
              },
              {
                label: "Dormant",
                pct: churnStats.dormant,
                count: churnStats.dormantCount,
                color: "bg-rose-500",
                textColor: "text-rose-600 dark:text-rose-400",
                desc: "Score < 50",
              },
              ].map((seg) => (
                <div key={seg.label} className="space-y-1">
                  <div className="flex justify-between items-center text-xs font-bold">
                    <div>
                      <span className="font-extrabold text-zinc-850 dark:text-zinc-200">{seg.label}</span>
                      <span className="text-[9px] text-zinc-400 ml-1.5">({seg.desc})</span>
                    </div>
                    <span className={`font-black text-sm ${seg.textColor}`}>{seg.pct}%</span>
                  </div>
                  <div className="h-2 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${seg.color}`}
                      style={{ width: `${seg.pct}%` }}
                    />
                  </div>
                  <p className="text-[9px] text-zinc-400 font-semibold">{seg.count} customers</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Advanced Filters Toolbar */}
      <div
        className="p-4 rounded-2xl border space-y-3.5"
        style={{
          backgroundColor: "var(--sr-surface)",
          borderColor: "var(--sr-border)",
        }}
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-bold">
          {/* Search bar */}
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <input
              type="text"
              placeholder="Search by Name, Email, GST, Tags, Tiers..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-medium focus:outline-none"
            />
          </div>

          {/* Loyalty Tier dropdown */}
          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 focus:outline-none"
          >
            <option value="all">All Loyalty Tiers</option>
            <option value="bronze">Bronze Member</option>
            <option value="silver">Silver Member</option>
            <option value="gold">Gold Member</option>
            <option value="platinum">Platinum Member</option>
            <option value="diamond">Diamond VIP</option>
          </select>

          {/* CRM Segment dropdown */}
          <select
            value={segmentFilter}
            onChange={(e) => setSegmentFilter(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 focus:outline-none"
          >
            <option value="all">All Customer Segments</option>
            <option value="vip">VIP Customers</option>
            <option value="dormant">Dormant Accounts</option>
            <option value="repeat">Repeat Shoppers</option>
            <option value="new">New Registrations</option>
          </select>
        </div>
      </div>

      {/* Customer Directory Table Listing */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-900 bg-white dark:bg-zinc-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs font-semibold">
            <thead>
              <tr className="bg-zinc-50 dark:bg-zinc-950/20 text-zinc-450 border-b border-zinc-200 dark:border-zinc-800 text-[10px] uppercase tracking-wider">
                <th className="p-4">Customer</th>
                <th className="p-4">Loyalty Tier</th>
                <th className="p-4 text-center">Segmentation Tags</th>
                <th className="p-4 text-right">Lifetime spend</th>
                <th className="p-4 text-center">Orders Count</th>
                <th className="p-4 text-right">Wallet Balance</th>
                <th className="p-4 text-center">GST Number</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-150 dark:divide-zinc-800 text-zinc-750 dark:text-zinc-350">
              {filteredCustomers.length > 0 ? (
                filteredCustomers.map((c) => {
                  const profile = getCRMProfile(c.id);
                  const tier = LOYALTY_LEVELS.find((l) => l.level === profile.level) || LOYALTY_LEVELS[0];
                  const customerLtv = ltvMap[c.id] || 0;
                  const customerOrdersCount = ordersCountMap[c.id] || 0;

                  return (
                    <tr
                      key={c.id}
                      className="hover:bg-zinc-50/50 dark:hover:bg-zinc-950/10 cursor-pointer"
                      onClick={() => router.push(`/customers/${c.id}`)}
                    >
                      <td className="p-4">
                        <div className="font-extrabold text-zinc-950 dark:text-zinc-50">{c.name}</div>
                        {c.email && <div className="text-[10px] text-zinc-400 mt-0.5">{c.email}</div>}
                      </td>
                      <td className="p-4">
                        <span
                          className="inline-flex items-center gap-1.5 text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded border text-zinc-950"
                          style={{ backgroundColor: tier.color, borderColor: `${tier.color}44` }}
                        >
                          <span className="text-[10px] leading-none tracking-tighter">
                            {"★".repeat(tier.stars)}{"☆".repeat(5 - tier.stars)}
                          </span>
                          {tier.label}
                        </span>
                      </td>
                      <td className="p-4 text-center">
                        <div className="flex flex-wrap justify-center gap-1 max-w-[200px] mx-auto">
                          {profile.tags?.length === 0 ? (
                            <span className="text-[10px] text-zinc-400 italic">None</span>
                          ) : (
                            profile.tags?.slice(0, 2).map((t) => (
                              <span
                                key={t}
                                className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border border-zinc-200/40 dark:border-zinc-700/60"
                              >
                                {t}
                              </span>
                            ))
                          )}
                          {profile.tags?.length > 2 && (
                            <span className="text-[9px] font-bold text-zinc-400 mt-0.5">
                              +{profile.tags.length - 2} more
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-4 text-right font-extrabold text-zinc-950 dark:text-zinc-50">
                        {formatCurrency(customerLtv)}
                      </td>
                      <td className="p-4 text-center font-extrabold">{customerOrdersCount} orders</td>
                      <td className="p-4 text-right font-extrabold text-indigo-600 dark:text-indigo-400">
                        {formatCurrency(profile.walletBalance)}
                      </td>
                      <td className="p-4 text-center font-mono text-[10px] text-zinc-550 dark:text-zinc-400 uppercase">
                        {profile.gstNumber || <span className="text-zinc-400 italic font-sans">Not set</span>}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="p-0">
                    <EmptyState
                      title="No Customers Found"
                      description="No registered CRM accounts match your filter segmentations."
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Analytics Insights Dashboard Stream */}
      <CrmInsightsPanel orders={orders} customers={customers} />

      {/* Manual customer registration modal */}
      <CustomerCreateModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={() => {
          toast("Customer profile registered successfully!", "success");
          loadDashboardData();
        }}
      />
    </div>
  );
}
