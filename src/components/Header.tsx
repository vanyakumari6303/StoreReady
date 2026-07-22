"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Bell, User, ChevronRight, Database, X, Save, LogOut, Store } from "lucide-react";
import { useAuth } from "@/lib/auth/auth-context";

interface HeaderProps {
  setMobileOpen: (open: boolean) => void;
}

export default function Header({ setMobileOpen }: HeaderProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [showConfig, setShowConfig] = useState(false);
  const [apiUrl, setApiUrl] = useState("http://localhost:8000/api/v1");
  const [tenantId, setTenantId] = useState("");
  const [token, setToken] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setApiUrl(localStorage.getItem("storeready_api_url") || "http://localhost:8000/api/v1");
      setTenantId(localStorage.getItem("storeready_tenant_id") || "");
      setToken(localStorage.getItem("storeready_token") || "");
    }
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof window !== "undefined") {
      localStorage.setItem("storeready_api_url", apiUrl);
      localStorage.setItem("storeready_tenant_id", tenantId);
      localStorage.setItem("storeready_token", token);
      setShowConfig(false);
      window.location.reload();
    }
  };

  const getPageTitle = () => {
    if (!pathname) return "Dashboard";
    const segment = pathname.split("/").filter(Boolean)[0];
    if (!segment) return "Dashboard";
    return segment.charAt(0).toUpperCase() + segment.slice(1);
  };

  return (
    <>
      {/* ── Top Header Bar ──────────────────────────────────────────── */}
      <header
        className="sticky top-0 z-10 flex items-center justify-between h-16 px-6 backdrop-blur-md"
        style={{
          backgroundColor: "color-mix(in srgb, var(--sr-surface) 90%, transparent)",
          borderBottom: "1px solid var(--sr-border)",
        }}
      >
        {/* Left: Mobile trigger + Breadcrumb */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => setMobileOpen(true)}
            className="md:hidden p-2 -ml-2 rounded-xl transition-colors"
            style={{ color: "var(--sr-text-secondary)" }}
            aria-label="Open sidebar"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>

          {/* Desktop breadcrumb */}
          <nav
            className="hidden sm:flex items-center gap-1.5 text-sm font-medium"
            aria-label="Breadcrumb"
          >
            <div className="flex items-center gap-1.5" style={{ color: "var(--sr-text-muted)" }}>
              <Store className="w-3.5 h-3.5" aria-hidden="true" />
              <span>StoreReady</span>
            </div>
            <ChevronRight className="w-3.5 h-3.5" style={{ color: "var(--sr-text-muted)" }} aria-hidden="true" />
            <span
              className="font-bold capitalize"
              style={{ color: "var(--sr-text-primary)" }}
            >
              {getPageTitle()}
            </span>
          </nav>

          {/* Mobile page title */}
          <h1
            className="sm:hidden text-lg font-bold capitalize"
            style={{ color: "var(--sr-text-primary)" }}
          >
            {getPageTitle()}
          </h1>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2">
          {/* Connection settings */}
          <button
            onClick={() => setShowConfig(true)}
            className="p-2 rounded-xl transition-all duration-200"
            style={{ color: "var(--sr-text-secondary)" }}
            aria-label="Configure connection settings"
            title="Configure connection settings"
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.backgroundColor = "var(--sr-background)";
              (e.currentTarget as HTMLElement).style.color = "var(--sr-text-primary)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.backgroundColor = "transparent";
              (e.currentTarget as HTMLElement).style.color = "var(--sr-text-secondary)";
            }}
          >
            <Database className="w-5 h-5" aria-hidden="true" />
          </button>

          {/* Notification Bell */}
          <Link
            href="/notifications"
            className="relative p-2 rounded-xl transition-all duration-200"
            style={{ color: "var(--sr-text-secondary)" }}
            aria-label="View notifications"
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.backgroundColor = "var(--sr-background)";
              (e.currentTarget as HTMLElement).style.color = "var(--sr-text-primary)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.backgroundColor = "transparent";
              (e.currentTarget as HTMLElement).style.color = "var(--sr-text-secondary)";
            }}
          >
            <Bell className="w-5 h-5" aria-hidden="true" />
            {/* Live indicator dot */}
            <span className="absolute top-1.5 right-1.5 flex h-2 w-2" aria-hidden="true">
              <span
                className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
                style={{ backgroundColor: "var(--sr-primary)" }}
              />
              <span
                className="relative inline-flex rounded-full h-2 w-2"
                style={{ backgroundColor: "var(--sr-primary)" }}
              />
            </span>
          </Link>

          {/* Divider */}
          <div
            className="w-px h-8 mx-1"
            style={{ backgroundColor: "var(--sr-border)" }}
            aria-hidden="true"
          />

          {/* User Info + Logout */}
          <div className="flex items-center gap-2">
            <div className="hidden md:flex flex-col text-right">
              <span
                className="text-sm font-bold leading-none"
                style={{ color: "var(--sr-text-primary)" }}
              >
                {user?.full_name || user?.email || "Guest User"}
              </span>
              <span
                className="text-[10px] font-bold uppercase tracking-wider mt-0.5"
                style={{ color: "var(--sr-text-muted)" }}
              >
                {user?.role} &middot; {(typeof window !== "undefined" &&
                  localStorage.getItem("storeready_tenant_id")?.substring(0, 8)) || "N/A"}
              </span>
            </div>

            {/* Avatar */}
            <div
              className="p-2 rounded-xl relative border"
              style={{
                backgroundColor: "var(--sr-secondary)",
                borderColor: "var(--sr-border)",
                color: "var(--sr-text-primary)",
              }}
              aria-label={`Logged in as ${user?.full_name || user?.email || "Guest"}`}
            >
              <User className="w-4 h-4" aria-hidden="true" />
              {/* Session active indicator */}
              <span
                className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full border-2"
                style={{
                  backgroundColor: "#9AB17A",
                  borderColor: "var(--sr-surface)",
                }}
                aria-hidden="true"
              />
            </div>

            {/* Logout */}
            <button
              onClick={logout}
              className="p-2 rounded-xl transition-all duration-200"
              style={{ color: "var(--sr-text-secondary)" }}
              title="Sign Out"
              aria-label="Sign Out"
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.backgroundColor = "var(--sr-error-soft)";
                (e.currentTarget as HTMLElement).style.color = "var(--sr-error)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.backgroundColor = "transparent";
                (e.currentTarget as HTMLElement).style.color = "var(--sr-text-secondary)";
              }}
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* ── Connection Config Modal ──────────────────────────────────── */}
      {showConfig && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="config-modal-title"
        >
          <div
            className="w-full max-w-md p-6 rounded-2xl shadow-2xl space-y-4 border"
            style={{
              backgroundColor: "var(--sr-surface)",
              borderColor: "var(--sr-border)",
            }}
          >
            <div className="flex items-center justify-between">
              <h3
                id="config-modal-title"
                className="text-lg font-bold flex items-center gap-2"
                style={{ color: "var(--sr-text-primary)" }}
              >
                <Database
                  className="w-5 h-5"
                  style={{ color: "var(--sr-primary)" }}
                  aria-hidden="true"
                />
                Backend Connection Settings
              </h3>
              <button
                onClick={() => setShowConfig(false)}
                className="p-1.5 rounded-xl transition-colors"
                style={{ color: "var(--sr-text-muted)" }}
                aria-label="Close settings modal"
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.backgroundColor = "var(--sr-background)";
                  (e.currentTarget as HTMLElement).style.color = "var(--sr-text-primary)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.backgroundColor = "transparent";
                  (e.currentTarget as HTMLElement).style.color = "var(--sr-text-muted)";
                }}
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-sm">
              {[
                { label: "API Base URL",         type: "text",     placeholder: "e.g. http://localhost:8000/api/v1", value: apiUrl,    setter: setApiUrl,    required: true,  mono: false },
                { label: "X-Tenant-ID (UUID)",   type: "text",     placeholder: "UUID of active tenant",             value: tenantId,  setter: setTenantId,  required: false, mono: false },
              ].map(({ label, type, placeholder, value, setter, required, mono }) => (
                <div key={label} className="space-y-1.5">
                  <label
                    className="font-semibold text-xs uppercase tracking-wider"
                    style={{ color: "var(--sr-text-secondary)" }}
                  >
                    {label}
                  </label>
                  <input
                    type={type}
                    required={required}
                    placeholder={placeholder}
                    value={value}
                    onChange={(e) => setter(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border text-sm ${mono ? "font-mono text-xs" : ""}`}
                    style={{
                      backgroundColor: "var(--sr-background)",
                      borderColor: "var(--sr-border)",
                      color: "var(--sr-text-primary)",
                      outline: "none",
                    }}
                    onFocus={(e) => {
                      (e.currentTarget as HTMLElement).style.boxShadow = `0 0 0 2px var(--sr-primary)`;
                      (e.currentTarget as HTMLElement).style.borderColor = "var(--sr-primary)";
                    }}
                    onBlur={(e) => {
                      (e.currentTarget as HTMLElement).style.boxShadow = "none";
                      (e.currentTarget as HTMLElement).style.borderColor = "var(--sr-border)";
                    }}
                  />
                </div>
              ))}

              <div className="space-y-1.5">
                <label
                  className="font-semibold text-xs uppercase tracking-wider"
                  style={{ color: "var(--sr-text-secondary)" }}
                >
                  Bearer Token (JWT)
                </label>
                <textarea
                  placeholder="JWT token retrieved from /auth/login"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 rounded-xl border font-mono text-xs"
                  style={{
                    backgroundColor: "var(--sr-background)",
                    borderColor: "var(--sr-border)",
                    color: "var(--sr-text-primary)",
                    outline: "none",
                  }}
                  onFocus={(e) => {
                    (e.currentTarget as HTMLElement).style.boxShadow = `0 0 0 2px var(--sr-primary)`;
                    (e.currentTarget as HTMLElement).style.borderColor = "var(--sr-primary)";
                  }}
                  onBlur={(e) => {
                    (e.currentTarget as HTMLElement).style.boxShadow = "none";
                    (e.currentTarget as HTMLElement).style.borderColor = "var(--sr-border)";
                  }}
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowConfig(false)}
                  className="px-4 py-2 rounded-xl font-semibold text-sm border transition-colors"
                  style={{
                    borderColor: "var(--sr-border)",
                    color: "var(--sr-text-secondary)",
                    backgroundColor: "transparent",
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLElement).style.backgroundColor = "var(--sr-background)";
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLElement).style.backgroundColor = "transparent";
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-sm transition-all duration-200 shadow-md"
                  style={{
                    backgroundColor: "var(--sr-primary)",
                    color: "#2D3748",
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLElement).style.opacity = "0.9";
                    (e.currentTarget as HTMLElement).style.transform = "translateY(-1px)";
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLElement).style.opacity = "1";
                    (e.currentTarget as HTMLElement).style.transform = "translateY(0)";
                  }}
                >
                  <Save className="w-4 h-4" aria-hidden="true" />
                  Save &amp; Connect
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
