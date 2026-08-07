"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Store, Key, Mail, Database, AlertCircle, ChevronDown, ShieldCheck, Phone, Sparkles } from "lucide-react";
import { useAuth } from "@/lib/auth/auth-context";
import LoadingSpinner from "@/components/LoadingSpinner";
import { getStoredAdminTenantId, storeAdminSession } from "@/lib/auth/auth";
import { defaultStorageProvider } from "@/lib/core/storage/storage-provider";
import { api } from "@/lib/api/client";
import GoogleLoginButton from "@/components/auth/GoogleLoginButton";
import PhoneLogin from "@/components/auth/PhoneLogin";

type AuthTab = "email" | "phone";

function LoginContent() {
  const { login } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [activeTab, setActiveTab] = useState<AuthTab>("email");
  const [tenantId, setTenantId] = useState("");
  const [storedTenant, setStoredTenant] = useState<string | null>(null);
  const [showTenantField, setShowTenantField] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expiredMsg, setExpiredMsg] = useState(false);

  useEffect(() => {
    // Option B: Auto-read stored tenant; show field only if absent
    const stored = getStoredAdminTenantId();
    setStoredTenant(stored);
    if (stored) setTenantId(stored);

    // Support ?tenant_id= URL param for merchant bookmark links
    const urlTenant = searchParams.get("tenant_id");
    if (urlTenant) {
      setTenantId(urlTenant);
      setStoredTenant(urlTenant);
      defaultStorageProvider.set("STOREREADY_ADMIN_TENANT_ID", urlTenant);
    }

    if (searchParams.get("expired") === "true") setExpiredMsg(true);
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setExpiredMsg(false);

    const activeTenant = tenantId.trim();
    if (!activeTenant) {
      setError("Store ID is required. Click 'Change Store ID' below or create a new business.");
      setLoading(false);
      setShowTenantField(true);
      return;
    }

    try {
      await login(email, password, activeTenant);
      router.refresh();
    } catch (err) {
      const e = err as { response?: { data?: { detail?: string } }; message?: string };
      setError(
        e.response?.data?.detail ||
        e.message ||
        "Authentication failed. Please verify your credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col justify-center items-center p-4 selection:bg-[#A7F0DD] selection:text-[#345C32]"
      style={{ background: "linear-gradient(135deg, #182A17 0%, #345C32 50%, #182A17 100%)" }}
    >
      {/* Brand */}
      <div className="mb-8 text-center">
        <div className="inline-flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-[#345C32] text-white shadow-lg shadow-[#345C32]/40">
            <Store className="w-6 h-6" />
          </div>
          <span className="text-2xl font-black text-white tracking-tight">StoreReady</span>
        </div>
        <p className="text-emerald-300 text-sm mt-2 font-medium">Merchant Dashboard &amp; Administration</p>
      </div>

      <div className="w-full max-w-md bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-black text-white tracking-tight">Sign In to Your Store</h1>
          <p className="text-slate-300 text-sm font-medium">Access your merchant dashboard and manage your business</p>
        </div>

        {/* Stored tenant indicator (Option B) */}
        {storedTenant && !showTenantField && (
          <div className="flex items-center gap-3 px-4 py-3 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl">
            <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-emerald-300 uppercase tracking-wider">Store Configured</p>
              <p className="text-xs font-mono text-emerald-400 truncate">{storedTenant}</p>
            </div>
          </div>
        )}

        {expiredMsg && (
          <div className="p-4 rounded-2xl flex items-start gap-3 bg-amber-500/10 border border-amber-500/20" role="alert">
            <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0 text-amber-400" />
            <p className="text-xs font-semibold text-amber-200">Your session has expired. Please sign in again.</p>
          </div>
        )}

        {error && (
          <div data-testid="login-error-alert" className="p-4 rounded-2xl flex items-start gap-3 bg-rose-500/10 border border-rose-500/20" role="alert" aria-live="polite">
            <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0 text-rose-400" />
            <p className="text-xs font-semibold text-rose-200">{error}</p>
          </div>
        )}

        {/* Auth Method Selector Tabs */}
        <div className="grid grid-cols-2 gap-2 p-1.5 bg-white/5 border border-white/10 rounded-2xl">
          <button
            type="button"
            data-testid="login-email-tab"
            onClick={() => setActiveTab("email")}
            className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              activeTab === "email"
                ? "bg-[#345C32] text-white shadow-md"
                : "text-slate-300 hover:text-white hover:bg-white/5"
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Email Sign In</span>
          </button>

          <button
            type="button"
            data-testid="login-phone-tab"
            onClick={() => setActiveTab("phone")}
            className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              activeTab === "phone"
                ? "bg-[#345C32] text-white shadow-md"
                : "text-slate-300 hover:text-white hover:bg-white/5"
            }`}
          >
            <Phone className="w-3.5 h-3.5 text-[#A7F0DD]" />
            <span>Phone OTP</span>
          </button>
        </div>

        {/* Tab 1: Email Login Form */}
        {activeTab === "email" && (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  id="login-email"
                  data-testid="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="owner@mybusiness.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-medium text-white placeholder-white/30 bg-white/5 border-white/10 focus:border-[#345C32] focus:ring-2 focus:ring-[#A7F0DD]/30 outline-none transition-all"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label htmlFor="login-password" className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Password
              </label>
              <div className="relative">
                <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  id="login-password"
                  data-testid="login-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-medium text-white placeholder-white/30 bg-white/5 border-white/10 focus:border-[#345C32] focus:ring-2 focus:ring-[#A7F0DD]/30 outline-none transition-all"
                />
              </div>
            </div>

            {/* Expandable Store ID field */}
            {(!storedTenant || showTenantField) && (
              <div className="space-y-1.5 p-4 bg-white/5 border border-white/10 rounded-2xl">
                <label htmlFor="login-tenant-id" className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Store ID (Tenant UUID)
                </label>
                <div className="relative">
                  <Database className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    id="login-tenant-id"
                    type="text"
                    placeholder="00000000-0000-0000-0000-000000000000"
                    value={tenantId}
                    onChange={(e) => { setTenantId(e.target.value); setStoredTenant(e.target.value || null); }}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-mono text-white placeholder-white/30 bg-white/5 border-white/10 focus:border-[#345C32] focus:ring-2 focus:ring-[#A7F0DD]/30 outline-none transition-all"
                  />
                </div>
                {!storedTenant && (
                  <p className="text-xs text-slate-400 pt-1">
                    Don&apos;t have a Store ID?{" "}
                    <button type="button" onClick={() => router.push("/register-business")} className="text-[#A7F0DD] font-bold hover:text-white underline underline-offset-2">
                      Create Your Business →
                    </button>
                  </p>
                )}
              </div>
            )}

            {/* Toggle for stored tenant */}
            {storedTenant && (
              <button
                type="button"
                onClick={() => setShowTenantField(!showTenantField)}
                className="flex items-center gap-1 text-xs text-slate-400 hover:text-white transition-colors font-semibold"
              >
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showTenantField ? "rotate-180" : ""}`} />
                {showTenantField ? "Hide Store ID" : "Change Store ID"}
              </button>
            )}

            <button
              id="merchant-login-btn"
              data-testid="login-submit-btn"
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all duration-200 shadow-lg disabled:opacity-60 bg-[#345C32] hover:bg-[#284926] active:scale-[0.98] text-white mt-2"
            >
              {loading ? <LoadingSpinner size="sm" className="text-current" /> : "Sign In to Dashboard"}
            </button>
          </form>
        )}

        {/* Tab 2: Phone OTP Authentication */}
        {activeTab === "phone" && (
          <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
            <PhoneLogin onSuccess={() => router.push("/dashboard")} />
          </div>
        )}

        {/* Social Authentication: Google OAuth */}
        <div className="space-y-4 pt-2">
          <div className="flex items-center">
            <div className="flex-1 h-[1px] bg-white/10" />
            <span className="px-3 text-xs text-slate-400 font-bold uppercase">Or Single Sign-On</span>
            <div className="flex-1 h-[1px] bg-white/10" />
          </div>

          <GoogleLoginButton />
        </div>

        {/* Footer Link */}
        <div className="text-center pt-4 border-t border-white/10">
          <p className="text-xs text-slate-400 font-medium">
            New to StoreReady?{" "}
            <button
              onClick={() => router.push("/register-business")}
              className="text-[#A7F0DD] font-bold hover:text-white underline underline-offset-2 transition-colors"
            >
              Create Your Business →
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex flex-col justify-center items-center p-4 bg-[#0f172a]" style={{ background: "linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)" }}>
        <LoadingSpinner size="lg" className="text-indigo-500" />
      </div>
    }>
      <LoginContent />
    </Suspense>
  );
}
