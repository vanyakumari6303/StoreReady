"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Shield, AlertTriangle, Lock, Activity, RefreshCw,
  CheckCircle, XCircle, Eye, Zap, Key, Clock, TrendingUp
} from "lucide-react";
import { defaultRiskScoreEngine, RiskSignals } from "@/lib/admin/security/risk-score";
import { defaultIncidentEngine, SecurityIncident, IncidentSeverity } from "@/lib/admin/security/incidents";
import { defaultSecretManager, SecretRecord } from "@/lib/admin/secret-manager";
import { defaultRateLimiter } from "@/lib/admin/engine/rate-limiter";
import { defaultTelemetry } from "@/lib/admin/engine/telemetry";

const TENANT_ID = "default";

// ───── Severity Badge ─────
function SeverityBadge({ severity }: { severity: IncidentSeverity | string }) {
  const map: Record<string, string> = {
    critical: "bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-400 border border-red-200 dark:border-red-800",
    high:     "bg-orange-100 text-orange-800 dark:bg-orange-950/40 dark:text-orange-400 border border-orange-200 dark:border-orange-800",
    medium:   "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200 dark:border-amber-800",
    low:      "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800",
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${map[severity] || map.low}`}>
      {severity}
    </span>
  );
}

// ───── Status Badge ─────
function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    open:          "bg-red-100 text-red-700 dark:bg-red-950/30 dark:text-red-400",
    assigned:      "bg-blue-100 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400",
    investigating: "bg-purple-100 text-purple-700 dark:bg-purple-950/30 dark:text-purple-400",
    resolved:      "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400",
    closed:        "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400",
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${map[status] || ""}`}>
      {status}
    </span>
  );
}

// ───── Risk Score Gauge ─────
function RiskGauge({ score }: { score: number }) {
  const color = score >= 80 ? "#ef4444" : score >= 60 ? "#f97316" : score >= 40 ? "#eab308" : "#22c55e";
  const label = score >= 80 ? "CRITICAL" : score >= 60 ? "HIGH" : score >= 40 ? "MEDIUM" : "LOW";
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative w-20 h-20">
        <svg viewBox="0 0 36 36" className="w-20 h-20 -rotate-90">
          <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e4e4e7" strokeWidth="3" />
          <circle cx="18" cy="18" r="15.9" fill="none" stroke={color} strokeWidth="3"
            strokeDasharray={`${score} ${100 - score}`} strokeLinecap="round" />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center rotate-90">
          <span className="text-lg font-black" style={{ color }}>{score}</span>
        </div>
      </div>
      <span className="text-[10px] font-bold tracking-wider" style={{ color }}>{label}</span>
    </div>
  );
}

// ───── Metric Stat Card ─────
function MetricCard({ icon: Icon, label, value, sub, color }: {
  icon: React.ElementType; label: string; value: string | number; sub?: string; color: string;
}) {
  return (
    <div className={`rounded-2xl border p-4 bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 flex items-start gap-3`}>
      <div className={`p-2 rounded-xl ${color}`}>
        <Icon className="w-4 h-4" />
      </div>
      <div>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">{label}</p>
        <p className="text-xl font-black text-zinc-900 dark:text-zinc-50">{value}</p>
        {sub && <p className="text-[10px] text-zinc-400 dark:text-zinc-500 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

// ───── Main Component ─────
export default function SecurityDashboard() {
  const [incidents, setIncidents] = useState<SecurityIncident[]>([]);
  const [secrets, setSecrets] = useState<Omit<SecretRecord, "hashedValue">[]>([]);
  const [riskScore, setRiskScore] = useState(0);
  const [telemetry, setTelemetry] = useState(defaultTelemetry.getMetrics());
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"incidents" | "secrets" | "rate">("incidents");

  // Rate limiter demo state
  const [rateLimitResult, setRateLimitResult] = useState<{allowed: boolean; remaining: number} | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [inc, sec] = await Promise.all([
        defaultIncidentEngine.listIncidents(TENANT_ID),
        defaultSecretManager.listSecrets(TENANT_ID),
      ]);

      // Simulate risk signals based on open incidents
      const signals: RiskSignals = {
        failedLoginCount: inc.filter(i => i.severity === "critical").length * 3,
        suspiciousLoginCount: inc.filter(i => i.severity === "high").length * 2,
        differentIpCount: inc.length > 0 ? 2 : 0,
        mfaFailures: inc.filter(i => i.severity === "critical").length,
        blockedApiCalls: Math.floor(inc.length * 0.5),
        unusualHour: false,
      };
      const assessment = defaultRiskScoreEngine.assess("demo_user", signals);

      setIncidents(inc);
      setSecrets(sec);
      setRiskScore(assessment.score);
      setTelemetry(defaultTelemetry.getMetrics());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function createDemoIncident() {
    await defaultIncidentEngine.openIncident(
      TENANT_ID, "usr_demo",
      "Suspicious login attempt detected from unknown IP",
      72,
      "high"
    );
    await load();
  }

  async function createDemoSecret() {
    await defaultSecretManager.storeSecret(
      TENANT_ID,
      `smtp_credentials_${Date.now()}`,
      "smtp",
      "super_secret_password_123",
      "SMTP credentials for transactional emails"
    );
    await load();
  }

  async function resolveIncident(id: string) {
    await defaultIncidentEngine.resolveIncident(TENANT_ID, id);
    await load();
  }

  async function testRateLimit() {
    const result = await defaultRateLimiter.check({
      scope: "user",
      key: "demo_user",
      maxRequests: 5,
      windowSeconds: 60,
    });
    setRateLimitResult({ allowed: result.allowed, remaining: result.remaining });
  }

  const openCount = incidents.filter(i => i.status === "open").length;
  const criticalCount = incidents.filter(i => i.severity === "critical").length;
  const errorRate = Math.round(telemetry.errorRate * 100);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-zinc-900 dark:text-zinc-50">Security Platform</h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
            Real-time threat monitoring, incident management & secret vault
          </p>
        </div>
        <button onClick={load}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-sm font-semibold text-zinc-700 dark:text-zinc-200 transition-colors">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-pulse">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 rounded-2xl bg-zinc-100 dark:bg-zinc-800" />
          ))}
        </div>
      ) : (
        <>
          {/* Metrics Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <MetricCard icon={AlertTriangle} label="Open Incidents" value={openCount}
              sub={`${criticalCount} critical`} color="bg-red-100 text-red-600 dark:bg-red-950/40 dark:text-red-400" />
            <MetricCard icon={Shield} label="Risk Score" value={`${riskScore}/100`}
              sub={riskScore >= 60 ? "Attention needed" : "Within safe range"}
              color="bg-orange-100 text-orange-600 dark:bg-orange-950/40 dark:text-orange-400" />
            <MetricCard icon={Key} label="Active Secrets" value={secrets.length}
              sub="Hashed vault entries" color="bg-purple-100 text-purple-600 dark:bg-purple-950/40 dark:text-purple-400" />
            <MetricCard icon={TrendingUp} label="Auth Failures" value={telemetry.authorizationFailures}
              sub={`${errorRate}% error rate`} color="bg-blue-100 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400" />
          </div>

          {/* Risk Gauge + Alert */}
          {riskScore >= 60 && (
            <div className="rounded-2xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/20 p-4 flex items-center gap-4">
              <RiskGauge score={riskScore} />
              <div>
                <p className="font-bold text-red-800 dark:text-red-300">⚠ Elevated Threat Level Detected</p>
                <p className="text-sm text-red-700 dark:text-red-400 mt-1">
                  Risk score is {riskScore}/100. {openCount} open incidents require attention.
                  Consider reviewing recent sessions and rate-limiting suspicious IPs.
                </p>
              </div>
            </div>
          )}

          {/* Tab Navigation */}
          <div className="flex gap-1 p-1 bg-zinc-100 dark:bg-zinc-800 rounded-xl w-fit">
            {(["incidents", "secrets", "rate"] as const).map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                className={`px-4 py-1.5 rounded-lg text-sm font-semibold capitalize transition-colors ${
                  activeTab === tab
                    ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-50 shadow-sm"
                    : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                }`}>
                {tab === "rate" ? "Rate Limiter" : tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          {/* ── Incidents Tab ── */}
          {activeTab === "incidents" && (
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
              <div className="flex items-center justify-between p-4 border-b border-zinc-100 dark:border-zinc-800">
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                  <Shield className="w-4 h-4 text-red-500" /> Security Incidents
                </h3>
                <button onClick={createDemoIncident}
                  className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors">
                  + Simulate Incident
                </button>
              </div>

              {incidents.length === 0 ? (
                <div className="p-12 text-center">
                  <CheckCircle className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
                  <p className="text-sm font-semibold text-zinc-600 dark:text-zinc-400">No active incidents</p>
                  <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-1">All systems operating normally</p>
                </div>
              ) : (
                <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {incidents.map(incident => (
                    <div key={incident.id}
                      className="p-4 flex items-center gap-4 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <SeverityBadge severity={incident.severity} />
                          <StatusBadge status={incident.status} />
                        </div>
                        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-50 truncate">{incident.title}</p>
                        <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5">
                          {incident.id} · Risk: {incident.riskScore}/100 · {new Date(incident.createdAt).toLocaleString()}
                        </p>
                      </div>
                      {incident.status === "open" && (
                        <button onClick={() => resolveIncident(incident.id)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 text-xs font-semibold hover:bg-emerald-100 transition-colors">
                          Resolve
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── Secrets Tab ── */}
          {activeTab === "secrets" && (
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
              <div className="flex items-center justify-between p-4 border-b border-zinc-100 dark:border-zinc-800">
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-purple-500" /> Secret Vault
                  <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">(hashed — plaintext never stored)</span>
                </h3>
                <button onClick={createDemoSecret}
                  className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold transition-colors">
                  + Store Secret
                </button>
              </div>

              {secrets.length === 0 ? (
                <div className="p-12 text-center">
                  <Key className="w-12 h-12 text-zinc-300 dark:text-zinc-600 mx-auto mb-3" />
                  <p className="text-sm font-semibold text-zinc-600 dark:text-zinc-400">No secrets stored</p>
                  <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-1">Add SMTP, database, payment or JWT secrets</p>
                </div>
              ) : (
                <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {secrets.map(secret => (
                    <div key={secret.id} className="p-4 flex items-center gap-4 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                      <div className="p-2 rounded-lg bg-purple-50 dark:bg-purple-950/30">
                        <Key className="w-4 h-4 text-purple-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">{secret.name}</p>
                        <p className="text-xs text-zinc-400 dark:text-zinc-500">
                          {secret.type.toUpperCase()} · {secret.active ? "Active" : "Revoked"} · Added {new Date(secret.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Eye className="w-3 h-3 text-zinc-300 dark:text-zinc-600" />
                        <span className="text-xs text-zinc-400 dark:text-zinc-500 font-mono">••••••••••••</span>
                      </div>
                      <span className={`w-2 h-2 rounded-full ${secret.active ? "bg-emerald-400" : "bg-zinc-300"}`} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── Rate Limiter Tab ── */}
          {activeTab === "rate" && (
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-4">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-500" /> Sliding Window Rate Limiter
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Tests per-user rate limiting: 5 requests/60 seconds with burst allowance.
                Click repeatedly to hit the limit.
              </p>

              <button onClick={testRateLimit}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm transition-colors">
                Fire Test Request
              </button>

              {rateLimitResult && (
                <div className={`rounded-xl p-4 border ${
                  rateLimitResult.allowed
                    ? "bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900"
                    : "bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-900"
                }`}>
                  <div className="flex items-center gap-2 mb-1">
                    {rateLimitResult.allowed
                      ? <CheckCircle className="w-4 h-4 text-emerald-600" />
                      : <XCircle className="w-4 h-4 text-red-600" />
                    }
                    <span className={`text-sm font-bold ${rateLimitResult.allowed ? "text-emerald-800 dark:text-emerald-300" : "text-red-800 dark:text-red-300"}`}>
                      {rateLimitResult.allowed ? "Request Allowed" : "Rate Limit Exceeded"}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">
                    {rateLimitResult.remaining} requests remaining in window
                  </p>
                </div>
              )}

              <div className="grid grid-cols-3 gap-3 pt-2">
                {[
                  { label: "Window", value: "60 seconds", icon: Clock },
                  { label: "Max Requests", value: "5 / window", icon: Activity },
                  { label: "Algorithm", value: "Sliding Window", icon: TrendingUp },
                ].map(({ label, value, icon: Icon }) => (
                  <div key={label} className="rounded-xl bg-zinc-50 dark:bg-zinc-800 p-3 text-center">
                    <Icon className="w-4 h-4 text-zinc-400 mx-auto mb-1" />
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">{label}</p>
                    <p className="text-sm font-bold text-zinc-800 dark:text-zinc-200">{value}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
