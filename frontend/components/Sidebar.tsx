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
  Ticket,
  Globe,
  Receipt,
  Warehouse,
  Wallet,
  HeartHandshake,
  ExternalLink,
  Wand2,
  FileText,
  ShieldCheck,
} from "lucide-react";
import { getStoredAdminTenantId } from "@/lib/auth/auth";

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
    { name: "Dashboard",           href: "/dashboard",     icon: LayoutDashboard },
    { name: "Launch Wizard",       href: "/setup-store",   icon: Wand2 },
    { name: "POS Terminal",        href: "/pos",           icon: Receipt },
    { name: "Orders",              href: "/orders",        icon: ShoppingCart },
    { name: "Inventory",           href: "/inventory",     icon: Package },
    { name: "Procurement",         href: "/procurement",   icon: Warehouse },
    { name: "Suppliers",           href: "/suppliers",     icon: Truck },
    { name: "Customers",           href: "/customers",     icon: Users },
    { name: "CRM & Loyalty",       href: "/crm",           icon: HeartHandshake },
    { name: "Promotions Engine",   href: "/promotions",    icon: Ticket },
    { name: "Analytics",           href: "/analytics",     icon: BarChart3 },
    { name: "BI Reports",          href: "/reports",       icon: FileText },
    { name: "Finance & Accounting",href: "/finance",       icon: Wallet },
    { name: "System Admin",        href: "/admin",         icon: ShieldCheck },
    { name: "Notifications",       href: "/notifications", icon: Bell },
    { name: "Settings",            href: "/settings",      icon: Settings },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#345C32] border-r border-[#284926] text-white">
      {/* ── Brand Header ──────────────────────────────────────────── */}
      <div
        className={`flex items-center h-16 px-5 border-b border-[#284926] ${
          isCollapsed ? "justify-center" : "justify-between"
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          {/* Brand Icon */}
          <div className="p-2 rounded-xl bg-[#9CAC54] text-white shadow-sm flex-shrink-0">
            <Store className="w-5 h-5" />
          </div>

          {/* Brand Name */}
          {!isCollapsed && (
            <span className="font-extrabold text-lg tracking-tight leading-none text-white truncate">
              StoreReady
            </span>
          )}
        </div>

        {/* Mobile close */}
        <button
          onClick={() => setMobileOpen(false)}
          className="md:hidden p-1.5 rounded-lg text-white/80 hover:text-white transition-colors"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* ── Navigation Links ──────────────────────────────────────── */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Main navigation">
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
                flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group relative text-sm font-semibold
                ${isCollapsed ? "justify-center" : ""}
                ${
                  isActive
                    ? "bg-[#9CAC54] text-white shadow-sm font-bold"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
                }
              `}
            >
              <Icon
                className={`w-5 h-5 flex-shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                  isActive ? "text-white" : "text-white/80 group-hover:text-white"
                }`}
                aria-hidden="true"
              />

              {!isCollapsed && (
                <span className="tracking-wide">{item.name}</span>
              )}

              {/* Active indicator pill */}
              {isActive && !isCollapsed && (
                <span className="ml-auto w-1.5 h-1.5 rounded-full bg-white flex-shrink-0" aria-hidden="true" />
              )}

              {/* Collapsed tooltip */}
              {isCollapsed && (
                <div
                  className="absolute left-14 invisible group-hover:visible text-xs font-bold px-3 py-1.5 rounded-lg shadow-lg whitespace-nowrap z-50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-[#1E1E1E] text-white border border-white/10"
                  role="tooltip"
                >
                  {item.name}
                </div>
              )}
            </Link>
          );
        })}
      </nav>

      {/* ── Bottom Section: Storefront Link & Collapse Toggle ──────── */}
      <div className="p-3 space-y-2 border-t border-[#284926] bg-[#2B4C29]">
        <a
          href={`/store?tenant_id=${getStoredAdminTenantId() || "default"}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => setMobileOpen(false)}
          className={`
            flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 border group font-bold text-sm
            bg-[#A7F0DD]/20 hover:bg-[#A7F0DD]/30 text-[#A7F0DD] border-[#A7F0DD]/30
            ${isCollapsed ? "justify-center" : ""}
          `}
          title="Open public storefront in a new tab"
        >
          <Globe className="w-5 h-5 flex-shrink-0 text-[#A7F0DD]" />
          {!isCollapsed && (
            <span className="flex-1 flex items-center justify-between text-xs tracking-tight">
              View Storefront
              <ExternalLink className="w-3.5 h-3.5 opacity-70 group-hover:opacity-100 transition-opacity" />
            </span>
          )}
        </a>

        {/* Collapse Toggle (Desktop Only) */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="hidden md:flex w-full items-center justify-center gap-2 py-2 px-3 rounded-xl transition-all duration-200 text-xs font-bold uppercase tracking-wider bg-white/10 hover:bg-white/20 text-white border border-white/10"
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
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
          <div
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm"
            aria-hidden="true"
          />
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
