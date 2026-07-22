"use client";

import React, { useState, useEffect } from "react";
import { PageHeader, useToast } from "@/components/ui";
import { LocalAdminRepository } from "@/lib/admin/admin-repository";
import type { User } from "@/lib/admin/types";
import StoreAssignments from "@/components/admin/StoreAssignments";

const repository = new LocalAdminRepository();

const AVAILABLE_STORES = [
  { id: "store_01", name: "Downtown Flagship" },
  { id: "store_02", name: "Westside Mall Outlet" },
  { id: "store_03", name: "Airport Terminal Shop" },
  { id: "store_04", name: "Central Warehouse" },
  { id: "store_05", name: "Online Fulfillment Center" },
];

export default function StoresPage() {
  const { toast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const tenantId = typeof window !== "undefined" ? localStorage.getItem("auth_tenant") || "default" : "default";

  useEffect(() => { loadUsers(); }, []);

  async function loadUsers() {
    try {
      setLoading(true);
      const data = await repository.getUsers(tenantId);
      setUsers(data);
    } catch { toast("Failed to load users.", "error"); }
    finally { setLoading(false); }
  }

  async function handleAssign(userId: string, storeId: string) {
    const user = users.find((u) => u.id === userId);
    if (!user) return;
    if (user.stores.includes(storeId)) {
      toast("User is already assigned to this store.", "warning");
      return;
    }
    await repository.saveUser(tenantId, { ...user, stores: [...user.stores, storeId] });
    toast("Store assignment updated.", "success");
    loadUsers();
  }

  if (loading) return <div className="p-6">Loading store assignments…</div>;

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="Store Branch Management" subtitle={`${AVAILABLE_STORES.length} retail locations configured`} />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {AVAILABLE_STORES.map((s) => (
          <div key={s.id} className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
            <div className="flex items-center gap-3">
              <span className="text-2xl">🏪</span>
              <div>
                <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">{s.name}</h4>
                <p className="text-[10px] font-mono text-zinc-400">{s.id}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
      <StoreAssignments users={users} availableStores={AVAILABLE_STORES} onAssign={handleAssign} />
    </div>
  );
}
