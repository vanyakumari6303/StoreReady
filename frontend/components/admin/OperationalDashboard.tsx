"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Server, CheckCircle, AlertTriangle, XCircle, RefreshCw,
  Activity, Shield, Cpu, Database, Zap, Clock,
  BarChart2, Package, BadgeCheck, GitBranch
} from "lucide-react";
import { defaultHealthMonitor, SubsystemHealth, HealthStatus, SystemHealthReport } from "@/lib/admin/engine/health";
import { defaultTelemetry } from "@/lib/admin/engine/telemetry";
import { defaultLicenseManager } from "@/lib/admin/licensing/license-manager";
import { defaultWorkflowEngine as defaultApprovalWorkflowEngine, ApprovalWorkflow } from "@/lib/admin/workflows/approval-workflow";

const TENANT_ID = "default";

// ───── Health Icon ─────
function HealthIcon({ status }: { status: HealthStatus }) {
  if (status === "healthy")  return <CheckCircle className="w-4 h-4 text-emerald-500" />;
  if (status === "warning")  return <AlertTriangle className="w-4 h-4 text-amber-500" />;
  return <XCircle className="w-4 h-4 text-red-500" />;
}

// ───── Health Badge ─────
function HealthBadge({ status }: { status: HealthStatus }) {
  const map: Record<HealthStatus, string> = {
    healthy: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900",
    warning: "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200 dark:border-amber-900",
    critical:"bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-400 border border-red-200 dark:border-red-900",
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${map[status]}`}>
      {status}
    </span>
  );
}

// ───── Subsystem Card ─────
function SubsystemCard({ sub }: { sub: SubsystemHealth }) {
  const iconMap: Record<string, React.ElementType> = {
    "Storage (localStorage)": Database,
    "Memory Cache": Cpu,
    "Session Engine": Shield,
    "Audit Chain": GitBranch,
    "Feature Flags": Zap,
    "Event Bus": Activity,
  };
  const Icon = iconMap[sub.name] || Server;

  return (
    <div className="flex items-center gap-3 p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors">
      <div className="p-2 rounded-lg bg-zinc-50 dark:bg-zinc-800">
        <Icon className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-50 truncate">{sub.name}</p>
        <p className="text-xs text-zinc-400 dark:text-zinc-500 truncate">{sub.message}</p>
        {sub.latencyMs !== undefined && (
          <p className="text-[10px] text-zinc-400 dark:text-zinc-600">{sub.latencyMs}ms</p>
        )}
      </div>
      <div className="flex items-center gap-2">
        <HealthIcon status={sub.status} />
        <HealthBadge status={sub.status} />
      </div>
    </div>
  );
}

// ───── Telemetry Bar ─────
function TelemetryBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">{label}</span>
        <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">{value.toFixed(2)}</span>
      </div>
      <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800">
        <div className={`h-1.5 rounded-full transition-all duration-500 ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

// ───── Workflow Badge ─────
function WorkflowBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    pending:  "bg-amber-100 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400",
    approved: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400",
    rejected: "bg-red-100 text-red-700 dark:bg-red-950/30 dark:text-red-400",
    delegated:"bg-blue-100 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400",
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${map[status] || ""}`}>
      {status}
    </span>
  );
}

// ───── Main Component ─────
export default function OperationalDashboard() {
  const [health, setHealth] = useState<Awaited<ReturnType<typeof defaultHealthMonitor.runCheck>> | null>(null);
  const [metrics, setMetrics] = useState(defaultTelemetry.getMetrics());
  const [license, setLicense] = useState<Awaited<ReturnType<typeof defaultLicenseManager.getLicense>>>(null);
  const [workflows, setWorkflows] = useState<ApprovalWorkflow[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"health" | "telemetry" | "licensing" | "workflows">("health");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [healthReport, lic, wfs] = await Promise.all([
        defaultHealthMonitor.runCheck(TENANT_ID),
        defaultLicenseManager.getLicense(TENANT_ID),
        defaultApprovalWorkflowEngine.listWorkflows(TENANT_ID),
      ]);
      setHealth(healthReport);
      setLicense(lic);
      setWorkflows(wfs);
      setMetrics(defaultTelemetry.getMetrics());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function provisionTrialLicense() {
    const expires = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
    await defaultLicenseManager.issueLicense(TENANT_ID, "trial", expires);
    await load();
  }

  async function startDemoWorkflow() {
    await defaultApprovalWorkflowEngine.startWorkflow(
      TENANT_ID, "usr_manager_01",
      "DISCOUNT_APPROVAL",
      `disc_${Date.now()}`,
      "25% discount approval for Q3 promotion"
    );
    await load();
  }

  const overallStatus = health?.overallStatus ?? "healthy";
  const statusColor = overallStatus === "healthy" ? "text-emerald-600" : overallStatus === "warning" ? "text-amber-600" : "text-red-600";
  const statusBg = overallStatus === "healthy" ? "bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900" : overallStatus === "warning" ? "bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900" : "bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-900";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-zinc-900 dark:text-zinc-50">Operational Dashboard</h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
            Health monitoring, telemetry, licensing & approval workflows
          </p>
        </div>
        <button onClick={load}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-sm font-semibold text-zinc-700 dark:text-zinc-200 transition-colors">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-pulse">
          {[...Array(4)].map((_, i) => <div key={i} className="h-24 rounded-2xl bg-zinc-100 dark:bg-zinc-800" />)}
        </div>
      ) : (
        <>
          {/* Overall Health Banner */}
          <div className={`rounded-2xl border p-4 flex items-center gap-4 ${statusBg}`}>
            <div className="p-3 rounded-xl bg-white dark:bg-zinc-900 shadow-sm">
              <Server className={`w-6 h-6 ${statusColor}`} />
            </div>
            <div className="flex-1">
              <p className={`font-bold ${statusColor}`}>
                System Status: {overallStatus.toUpperCase()}
              </p>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
                {health?.subsystems.length ?? 0} subsystems monitored ·
                Last checked {health?.checkedAt ? new Date(health.checkedAt).toLocaleTimeString() : "—"}
              </p>
            </div>
            <HealthBadge status={overallStatus} />
          </div>

          {/* Tabs */}
          <div className="flex gap-1 p-1 bg-zinc-100 dark:bg-zinc-800 rounded-xl w-fit flex-wrap">
            {(["health", "telemetry", "licensing", "workflows"] as const).map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                className={`px-4 py-1.5 rounded-lg text-sm font-semibold capitalize transition-colors ${
                  activeTab === tab
                    ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-50 shadow-sm"
                    : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                }`}>
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          {/* ── Health Tab ── */}
          {activeTab === "health" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {health?.subsystems.map(sub => (
                <SubsystemCard key={sub.name} sub={sub} />
              ))}
            </div>
          )}

          {/* ── Telemetry Tab ── */}
          {activeTab === "telemetry" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4">
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                  <BarChart2 className="w-4 h-4 text-blue-500" /> Request Metrics
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: "Total Requests", value: metrics.totalRequests, color: "text-zinc-900 dark:text-zinc-50" },
                    { label: "Total Errors", value: metrics.totalErrors, color: "text-red-600 dark:text-red-400" },
                    { label: "Auth Failures", value: metrics.authorizationFailures, color: "text-orange-600 dark:text-orange-400" },
                    { label: "Cache Hits", value: metrics.cacheHits, color: "text-emerald-600 dark:text-emerald-400" },
                  ].map(({ label, value, color }) => (
                    <div key={label} className="rounded-xl bg-zinc-50 dark:bg-zinc-800 p-3">
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">{label}</p>
                      <p className={`text-xl font-black ${color}`}>{value}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4">
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-purple-500" /> Latency & Efficiency
                </h3>
                <TelemetryBar label="Avg Latency (ms)" value={metrics.averageLatencyMs} max={10} color="bg-blue-400" />
                <TelemetryBar label="P95 Latency (ms)" value={metrics.p95LatencyMs} max={20} color="bg-purple-400" />
                <TelemetryBar label="Cache Hit Ratio" value={metrics.cacheHitRatio * 100} max={100} color="bg-emerald-400" />
                <TelemetryBar label="Error Rate (%)" value={metrics.errorRate * 100} max={100} color="bg-red-400" />
              </div>
            </div>
          )}

          {/* ── Licensing Tab ── */}
          {activeTab === "licensing" && (
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-5">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                <BadgeCheck className="w-4 h-4 text-indigo-500" /> License & Entitlements
              </h3>

              {!license ? (
                <div className="text-center py-8">
                  <Package className="w-12 h-12 text-zinc-300 dark:text-zinc-600 mx-auto mb-3" />
                  <p className="text-sm font-semibold text-zinc-600 dark:text-zinc-400">No license assigned</p>
                  <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-1 mb-4">Assign a license plan to enable platform features</p>
                  <button onClick={provisionTrialLicense}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm transition-colors">
                    Start 14-day Trial
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-xl bg-indigo-50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-900 p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-bold text-indigo-800 dark:text-indigo-300 capitalize">
                        {license.plan} Plan
                      </span>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${license.isActive ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400" : "bg-zinc-100 text-zinc-500"}`}>
                        {license.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>
                    <p className="text-xs text-indigo-600 dark:text-indigo-400">
                      Expires: {new Date(license.expiresAt).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {[
                      { label: "Max Users", value: license.limits.maxUsers === 9999 ? "Unlimited" : license.limits.maxUsers },
                      { label: "Max Stores", value: license.limits.maxStores === 999 ? "Unlimited" : license.limits.maxStores },
                      { label: "API Calls/Day", value: license.limits.maxApiCallsPerDay >= 999999 ? "Unlimited" : license.limits.maxApiCallsPerDay.toLocaleString() },
                      { label: "Storage (GB)", value: license.limits.maxStorageGb >= 9999 ? "Unlimited" : license.limits.maxStorageGb },
                      { label: "POS Registers", value: license.limits.maxPosRegisters >= 999 ? "Unlimited" : license.limits.maxPosRegisters },
                      { label: "Modules", value: license.limits.modulesEnabled.includes("*") ? "All" : license.limits.modulesEnabled.length },
                    ].map(({ label, value }) => (
                      <div key={label} className="rounded-xl bg-zinc-50 dark:bg-zinc-800 p-3 text-center">
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">{label}</p>
                        <p className="text-lg font-black text-zinc-900 dark:text-zinc-50">{value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── Workflows Tab ── */}
          {activeTab === "workflows" && (
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
              <div className="flex items-center justify-between p-4 border-b border-zinc-100 dark:border-zinc-800">
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                  <GitBranch className="w-4 h-4 text-blue-500" /> Approval Workflows
                </h3>
                <button onClick={startDemoWorkflow}
                  className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors">
                  + Start Workflow
                </button>
              </div>

              {workflows.length === 0 ? (
                <div className="p-12 text-center">
                  <GitBranch className="w-12 h-12 text-zinc-300 dark:text-zinc-600 mx-auto mb-3" />
                  <p className="text-sm font-semibold text-zinc-600 dark:text-zinc-400">No workflows started</p>
                  <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-1">Start a discount or journal approval workflow</p>
                </div>
              ) : (
                <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {workflows.map(wf => (
                    <div key={wf.id} className="p-4 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                      <div className="flex items-center gap-2 mb-1">
                        <WorkflowBadge status={wf.status} />
                        <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono">{wf.type}</span>
                        <span className="text-xs text-zinc-400 dark:text-zinc-600">·</span>
                        <span className="text-xs text-zinc-500 dark:text-zinc-400 capitalize">{wf.mode}</span>
                      </div>
                      <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">{wf.resourceDescription}</p>
                      <div className="flex items-center gap-3 mt-2">
                        {wf.steps.map((step, i) => (
                          <div key={step.id} className="flex items-center gap-1">
                            <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold border-2 ${
                              step.status === "approved" ? "bg-emerald-500 border-emerald-500 text-white" :
                              step.status === "rejected" ? "bg-red-500 border-red-500 text-white" :
                              "bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-600 text-zinc-400"
                            }`}>
                              {i + 1}
                            </div>
                            <span className="text-[10px] text-zinc-400 dark:text-zinc-500">{step.roleId.replace("role_", "")}</span>
                            {i < wf.steps.length - 1 && <span className="text-zinc-300 dark:text-zinc-600">→</span>}
                          </div>
                        ))}
                      </div>
                      <p className="text-[10px] text-zinc-400 dark:text-zinc-500 mt-2">
                        {wf.id} · Started {new Date(wf.createdAt).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
