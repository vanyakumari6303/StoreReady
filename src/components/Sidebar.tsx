"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  Truck,
  BarChart3,
  Bell,
  Settings,
  ChevronLeft,
  ChevronRight,
  X,
  Store,
} from "lucide-react";

interface SidebarProps {
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

export default function Sidebar({
  isCollapsed,
  setIsCollapsed,
  mobileOpen,
  setMobileOpen,
}: SidebarProps) {
  const pathname = usePathname();

  const menuItems = [
    { name: "Dashboard",     href: "/dashboard",     icon: LayoutDashboard },
    { name: "Inventory",     href: "/inventory",     icon: Package },
    { name: "Orders",        href: "/orders",        icon: ShoppingCart },
    { name: "Customers",     href: "/customers",     icon: Users },
    { name: "Suppliers",     href: "/suppliers",     icon: Truck },
    { name: "Analytics",     href: "/analytics",     icon: BarChart3 },
    { name: "Notifications", href: "/notifications", icon: Bell },
    { name: "Settings",      href: "/settings",      icon: Settings },
  ];

  const sidebarContent = (
    <div
      className="flex flex-col h-full border-r"
      style={{
        backgroundColor: "var(--sr-surface)",
        borderColor: "var(--sr-border)",
        color: "var(--sr-text-primary)",
      }}
    >
      {/* ── Brand Header ──────────────────────────────────────────── */}
      <div
        className={`flex items-center h-16 px-5 border-b ${
          isCollapsed ? "justify-center" : "justify-between"
        }`}
        style={{ borderColor: "var(--sr-border)" }}
      >
        <div className="flex items-center gap-3 min-w-0">
          {/* Brand Icon */}
          <div
            className="p-2 rounded-xl flex-shrink-0 shadow-sm"
            style={{
              backgroundColor: "var(--sr-primary)",
              color: "#2D3748",
            }}
          >
            <Store className="w-5 h-5" />
          </div>

          {/* Brand Name */}
          {!isCollapsed && (
            <span
              className="font-black text-lg tracking-tight leading-none truncate"
              style={{ color: "var(--sr-text-primary)" }}
            >
              StoreReady
            </span>
          )}
        </div>

        {/* Mobile close — only visible on mobile */}
        <button
          onClick={() => setMobileOpen(false)}
          className="md:hidden p-1.5 rounded-lg transition-colors"
          style={{ color: "var(--sr-text-secondary)" }}
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* ── Navigation Links ──────────────────────────────────────── */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto" aria-label="Main navigation">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href ||
            pathname?.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              aria-current={isActive ? "page" : undefined}
              className={`
                flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group relative
                ${isCollapsed ? "justify-center" : ""}
              `}
              style={
                isActive
                  ? {
                      backgroundColor: "var(--sr-primary)",
                      color: "#2D3748",
                      fontWeight: 700,
                      boxShadow: "0 2px 8px rgba(140, 192, 235, 0.35)",
                    }
                  : {
                      color: "var(--sr-text-secondary)",
                    }
              }
              onMouseEnter={(e) => {
                if (!isActive) {
                  (e.currentTarget as HTMLElement).style.backgroundColor =
                    "var(--sr-border-subtle)";
                  (e.currentTarget as HTMLElement).style.color =
                    "var(--sr-text-primary)";
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  (e.currentTarget as HTMLElement).style.backgroundColor =
                    "transparent";
                  (e.currentTarget as HTMLElement).style.color =
                    "var(--sr-text-secondary)";
                }
              }}
            >
              <Icon
                className="w-5 h-5 flex-shrink-0 transition-transform duration-200 group-hover:scale-105"
                aria-hidden="true"
              />

              {!isCollapsed && (
                <span className="text-sm tracking-wide">{item.name}</span>
              )}

              {/* Active indicator pill */}
              {isActive && !isCollapsed && (
                <span
                  className="ml-auto w-1.5 h-1.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: "#2D3748" }}
                  aria-hidden="true"
                />
              )}

              {/* Collapsed tooltip */}
              {isCollapsed && (
                <div
                  className="absolute left-14 invisible group-hover:visible text-xs font-semibold px-3 py-1.5 rounded-lg shadow-md whitespace-nowrap z-50 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                  style={{
                    backgroundColor: "var(--sr-surface)",
                    color: "var(--sr-text-primary)",
                    border: "1px solid var(--sr-border)",
                    boxShadow: "0 4px 12px rgba(140, 192, 235, 0.15)",
                  }}
                  role="tooltip"
                >
                  {item.name}
                </div>
              )}
            </Link>
          );
        })}
      </nav>

      {/* ── Divider ───────────────────────────────────────────────── */}
      <div
        className="mx-3 h-px"
        style={{ backgroundColor: "var(--sr-border-subtle)" }}
        aria-hidden="true"
      />

      {/* ── Collapse Toggle (Desktop Only) ────────────────────────── */}
      <div className="hidden md:block p-3">
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl transition-all duration-200 text-xs font-semibold uppercase tracking-wider"
          style={{
            backgroundColor: "var(--sr-background)",
            color: "var(--sr-text-secondary)",
            border: "1px solid var(--sr-border)",
          }}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLElement).style.backgroundColor =
              "var(--sr-secondary)";
            (e.currentTarget as HTMLElement).style.color =
              "var(--sr-text-primary)";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLElement).style.backgroundColor =
              "var(--sr-background)";
            (e.currentTarget as HTMLElement).style.color =
              "var(--sr-text-secondary)";
          }}
        >
          {isCollapsed ? (
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          ) : (
            <>
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              <span>Collapse</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Permanent Sidebar */}
      <aside
        className={`hidden md:block fixed top-0 bottom-0 left-0 z-20 h-screen transition-all duration-300 ${
          isCollapsed ? "w-18" : "w-64"
        }`}
        aria-label="Sidebar navigation"
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-40 flex">
          {/* Backdrop */}
          <div
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm"
            aria-hidden="true"
          />
          {/* Drawer */}
          <aside
            className="relative flex flex-col w-72 h-full max-w-xs animate-slide-in shadow-2xl"
            aria-label="Mobile sidebar navigation"
          >
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
