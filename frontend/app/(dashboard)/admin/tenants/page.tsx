"use client";

import React from "react";
import { PageHeader } from "@/components/ui";
import TenantCard from "@/components/admin/TenantCard";

export default function TenantsPage() {
  const tenantId = typeof window !== "undefined" ? localStorage.getItem("auth_tenant") || "default" : "default";

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="Tenant Administration" subtitle="Organization profile and platform governance" />
      <TenantCard tenantId={tenantId} usersCount={4} rolesCount={3} storesCount={5} />
      <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4">
        <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-150 pb-2">Organization Details</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="text-zinc-500 block font-semibold mb-1">Organization Name</label>
            <div className="px-3 py-2 border border-zinc-200 dark:border-zinc-700 rounded-lg bg-zinc-50 dark:bg-zinc-800">StoreReady Enterprise</div>
          </div>
          <div>
            <label className="text-zinc-500 block font-semibold mb-1">Billing Email</label>
            <div className="px-3 py-2 border border-zinc-200 dark:border-zinc-700 rounded-lg bg-zinc-50 dark:bg-zinc-800">billing@storeready.io</div>
          </div>
          <div>
            <label className="text-zinc-500 block font-semibold mb-1">License Tier</label>
            <div className="px-3 py-2 border border-zinc-200 dark:border-zinc-700 rounded-lg bg-zinc-50 dark:bg-zinc-800">Enterprise (Unlimited)</div>
          </div>
          <div>
            <label className="text-zinc-500 block font-semibold mb-1">Subscription Status</label>
            <div className="px-3 py-2 border border-zinc-200 dark:border-zinc-700 rounded-lg bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 font-bold">Active</div>
          </div>
        </div>
      </div>
    </div>
  );
}
