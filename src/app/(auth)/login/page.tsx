"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Store, Key, Mail, Database, AlertCircle } from "lucide-react";
import { useAuth } from "@/lib/auth/auth-context";
import LoadingSpinner from "@/components/LoadingSpinner";
import { GoogleLogin, CredentialResponse } from "@react-oauth/google";
import { api } from "@/lib/api/client";

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [tenantId, setTenantId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expiredMsg, setExpiredMsg] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setTenantId(localStorage.getItem("storeready_tenant_id") || "");
    }
    if (searchParams.get("expired") === "true") {
      setExpiredMsg(true);
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setExpiredMsg(false);

    if (!tenantId.trim()) {
      setError("X-Tenant-ID is required to locate your database context.");
      setLoading(false);
      return;
    }

    try {
      await login(email, password, tenantId.trim());
      // Successful login will trigger redirect in AuthProvider, but fallback just in case:
      router.refresh();
    } catch (err) {
      console.error(err);
      const e = err as { response?: { data?: { detail?: string } }; message?: string };
      setError(
        e.response?.data?.detail ||
        e.message ||
        "Authentication failed. Please verify credentials and Tenant ID."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async (credentialResponse: CredentialResponse) => {
    if (!tenantId.trim()) {
      setError("X-Tenant-ID is required to locate your database context.");
      return;
    }
    if (!credentialResponse.credential) {
      setError("Google sign-in failed: no credential received.");
      return;
    }
    setLoading(true);
    setError(null);
    setExpiredMsg(false);

    try {
      const res = await api.post<{ access_token: string; refresh_token: string }>(
        "/auth/google/login",
        { credential: credentialResponse.credential },
        { headers: { "X-Tenant-ID": tenantId.trim() } }
      );
      const { access_token, refresh_token } = res.data;
      localStorage.setItem("storeready_token", access_token);
      localStorage.setItem("storeready_refresh_token", refresh_token);
      localStorage.setItem("storeready_tenant_id", tenantId.trim());
      router.refresh();
    } catch (err) {
      console.error(err);
      const e = err as { response?: { data?: { detail?: string } }; message?: string };
      setError(
        e.response?.data?.detail ||
        e.message ||
        "Google sign-in failed. Please verify Tenant ID and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col justify-center items-center p-4"
      style={{ backgroundColor: "var(--sr-background)" }}
    >
      <div
        className="w-full max-w-md rounded-3xl p-8 shadow-xl space-y-6 border"
        style={{
          backgroundColor: "var(--sr-surface)",
          borderColor: "var(--sr-border)",
        }}
      >
        {/* Branding header */}
        <div className="flex flex-col items-center text-center space-y-2">
          <div
            className="p-3.5 rounded-2xl shadow-lg"
            style={{ backgroundColor: "var(--sr-primary)", color: "#2D3748" }}
          >
            <Store className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1
            className="text-2xl font-black tracking-tight"
            style={{ color: "var(--sr-text-primary)" }}
          >
            Sign In to StoreReady
          </h1>
          <p className="text-sm font-medium" style={{ color: "var(--sr-text-secondary)" }}>
            Enter your SaaS credentials to resume your session
          </p>
        </div>

        {expiredMsg && (
          <div
            className="p-4 rounded-2xl flex items-start gap-3 border"
            style={{
              backgroundColor: "var(--sr-warning-soft)",
              borderColor: "var(--sr-warning)",
            }}
            role="alert"
          >
            <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" style={{ color: "var(--sr-warning)" }} aria-hidden="true" />
            <p className="text-xs font-semibold leading-relaxed" style={{ color: "var(--sr-text-primary)" }}>
              Your session has expired. Please sign in again.
            </p>
          </div>
        )}

        {error && (
          <div
            className="p-4 rounded-2xl flex items-start gap-3 border"
            style={{
              backgroundColor: "var(--sr-error-soft)",
              borderColor: "var(--sr-error)",
            }}
            role="alert"
            aria-live="polite"
          >
            <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" style={{ color: "var(--sr-error)" }} aria-hidden="true" />
            <p className="text-xs font-semibold leading-relaxed" style={{ color: "var(--sr-text-primary)" }}>
              {error}
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Tenant ID */}
          <div className="space-y-1.5">
            <label
              htmlFor="login-tenant-id"
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: "var(--sr-text-secondary)" }}
            >
              Tenant ID (UUID)
            </label>
            <div className="relative">
              <Database className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "var(--sr-text-muted)" }} aria-hidden="true" />
              <input
                id="login-tenant-id"
                type="text"
                required
                placeholder="00000000-0000-0000-0000-000000000000"
                value={tenantId}
                onChange={(e) => setTenantId(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-medium"
                style={{
                  backgroundColor: "var(--sr-background)",
                  borderColor: "var(--sr-border)",
                  color: "var(--sr-text-primary)",
                  outline: "none",
                }}
                onFocus={(e) => {
                  e.currentTarget.style.boxShadow = "0 0 0 2px var(--sr-primary)";
                  e.currentTarget.style.borderColor = "var(--sr-primary)";
                }}
                onBlur={(e) => {
                  e.currentTarget.style.boxShadow = "none";
                  e.currentTarget.style.borderColor = "var(--sr-border)";
                }}
              />
            </div>
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <label
              htmlFor="login-email"
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: "var(--sr-text-secondary)" }}
            >
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "var(--sr-text-muted)" }} aria-hidden="true" />
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                placeholder="name@organization.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-medium"
                style={{
                  backgroundColor: "var(--sr-background)",
                  borderColor: "var(--sr-border)",
                  color: "var(--sr-text-primary)",
                  outline: "none",
                }}
                onFocus={(e) => {
                  e.currentTarget.style.boxShadow = "0 0 0 2px var(--sr-primary)";
                  e.currentTarget.style.borderColor = "var(--sr-primary)";
                }}
                onBlur={(e) => {
                  e.currentTarget.style.boxShadow = "none";
                  e.currentTarget.style.borderColor = "var(--sr-border)";
                }}
              />
            </div>
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <label
              htmlFor="login-password"
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: "var(--sr-text-secondary)" }}
            >
              Password
            </label>
            <div className="relative">
              <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "var(--sr-text-muted)" }} aria-hidden="true" />
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-medium"
                style={{
                  backgroundColor: "var(--sr-background)",
                  borderColor: "var(--sr-border)",
                  color: "var(--sr-text-primary)",
                  outline: "none",
                }}
                onFocus={(e) => {
                  e.currentTarget.style.boxShadow = "0 0 0 2px var(--sr-primary)";
                  e.currentTarget.style.borderColor = "var(--sr-primary)";
                }}
                onBlur={(e) => {
                  e.currentTarget.style.boxShadow = "none";
                  e.currentTarget.style.borderColor = "var(--sr-border)";
                }}
              />
            </div>
          </div>

          {/* Google OAuth Divider */}
          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t" style={{ borderColor: "var(--sr-border)" }} />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="px-2 bg-white dark:bg-zinc-950" style={{ color: "var(--sr-text-muted)" }}>
                Or continue with
              </span>
            </div>
          </div>

          {/* Google Sign-In Button */}
          <GoogleLogin
            onSuccess={handleGoogleLogin}
            onError={() => setError("Google sign-in was cancelled or failed.")}
            useOneTap={false}
            theme="outline"
            size="large"
            logo_alignment="left"
          />

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all duration-200 shadow-md disabled:opacity-60"
            style={{
              backgroundColor: "var(--sr-primary)",
              color: "#2D3748",
            }}
            onMouseEnter={(e) => {
              if (!loading) {
                (e.currentTarget as HTMLElement).style.opacity = "0.9";
                (e.currentTarget as HTMLElement).style.transform = "translateY(-1px)";
              }
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.opacity = loading ? "0.6" : "1";
              (e.currentTarget as HTMLElement).style.transform = "translateY(0)";
            }}
          >
            {loading ? (
              <LoadingSpinner size="sm" className="text-current" />
            ) : (
              "Sign In"
            )}
          </button>
        </form>

        {/* Footer nav */}
        <div className="text-center pt-2 space-y-1">
          <p className="text-xs font-medium" style={{ color: "var(--sr-text-muted)" }}>
            Register a new store owner?{" "}
            <button
              onClick={() => router.push("/register")}
              className="font-bold hover:underline transition-colors"
              style={{ color: "var(--sr-primary)" }}
            >
              Sign Up
            </button>
          </p>
          <p className="text-xs font-medium" style={{ color: "var(--sr-text-muted)" }}>
            New to StoreReady?{" "}
            <button
              onClick={() => router.push("/register-business")}
              className="font-bold hover:underline transition-colors"
              style={{ color: "var(--sr-primary)" }}
            >
              Create a Business
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
