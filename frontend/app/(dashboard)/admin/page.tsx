"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import { PageHeader, StatCard, useToast } from "@/components/ui";
import { LocalAdminRepository } from "@/lib/admin/admin-repository";
import type { User, Role, AuditRecord } from "@/lib/admin/types";
import Link from "next/link";
import LoadingSpinner from "@/components/LoadingSpinner";
import dynamic from "next/dynamic";

// Dynamically import TenantCard
const TenantCard = dynamic(() => import("@/components/admin/TenantCard"), { ssr: false, loading: () => <LoadingSpinner /> });

const repository = new LocalAdminRepository();

export default function AdminDashboardPage() {
  const { toast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const tenantId = typeof window !== "undefined" ? localStorage.getItem("auth_tenant") || "default" : "default";

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [u, r, a] = await Promise.all([
        repository.getUsers(tenantId),
        repository.getRoles(tenantId),
        repository.getAuditLogs(tenantId),
      ]);
      setUsers(u);
      setRoles(r);
      setAuditLogs(a);
    } catch {
      toast("Failed to load administration data.", "error");
    } finally {
      setLoading(false);
    }
  }, [tenantId, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const subPages = [
    { title: "User Management", desc: "Create, edit, and deactivate platform user accounts", href: "/admin/users", icon: "👤" },
    { title: "Roles & Permissions", desc: "Configure RBAC access control matrices", href: "/admin/roles", icon: "🛡️" },
    { title: "Active Sessions", desc: "Monitor and terminate user login sessions", href: "/admin/sessions", icon: "🔐" },
    { title: "Audit Trail", desc: "Review every administrative action logged", href: "/admin/audit", icon: "📋" },
    { title: "API Keys", desc: "Provision and rotate API access credentials", href: "/admin/api-keys", icon: "🔑" },
    { title: "Feature Flags", desc: "Toggle platform capabilities dynamically", href: "/admin/feature-flags", icon: "🚩" },
    { title: "Security Platform", desc: "Incident management, secret vault & rate-limiting", href: "/admin/security", icon: "🛡️" },
    { title: "Operations Center", desc: "Health monitoring, telemetry, licensing & workflows", href: "/admin/operations", icon: "⚙️" },
    { title: "Store Branches", desc: "Manage retail outlet locations and assignments", href: "/admin/stores", icon: "🏪" },
    { title: "Tenant Settings", desc: "Organization profile and billing configuration", href: "/admin/tenants", icon: "🏢" },
    { title: "Platform Analytics", desc: "RBAC benchmark diagnostics and metrics", href: "/admin/analytics", icon: "📊" },
  ];

  if (loading) {
    return <div className="p-6">Loading administration control center…</div>;
  }

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="Administration Control Center" subtitle="Platform governance, RBAC, security, and audit management" />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard title="Platform Users" value={`${users.length}`} icon="👤" color="indigo" />
        <StatCard title="RBAC Roles" value={`${roles.length}`} icon="🛡️" color="purple" />
        <StatCard title="Audit Entries" value={`${auditLogs.length}`} icon="📋" color="emerald" />
      </div>

      <TenantCard tenantId={tenantId} usersCount={users.length} rolesCount={roles.length} storesCount={2} />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {subPages.map((p) => (
          <Link
            key={p.title}
            href={p.href}
            className="p-5 rounded-2xl border border-[#E4E8E3] bg-white hover:border-[#345C32] hover:shadow-md transition-all group"
          >
            <div className="text-2xl mb-2">{p.icon}</div>
            <h4 className="text-sm font-extrabold text-[#1E1E1E] group-hover:text-[#345C32] transition-colors">{p.title}</h4>
            <p className="text-xs text-[#5F6368] font-semibold mt-1 leading-relaxed">{p.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
