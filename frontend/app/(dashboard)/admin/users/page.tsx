"use client";

import React, { useState, useEffect } from "react";
import { PageHeader, useToast } from "@/components/ui";
import { LocalAdminRepository } from "@/lib/admin/admin-repository";
import { createAdminEngine } from "@/lib/admin/admin-engine";
import { generateId } from "@/lib/admin/engine/helpers";
import type { User } from "@/lib/admin/types";
import UsersTable from "@/components/admin/UsersTable";
import UserForm from "@/components/admin/UserForm";

const repository = new LocalAdminRepository();
const engine = createAdminEngine({ repository });

export default function UsersPage() {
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

  async function handleCreateUser(name: string, email: string, roleId: string) {
    const newUser: User = {
      id: generateId("usr"),
      tenantId,
      name,
      email,
      roleId,
      active: true,
      stores: ["store_01"],
      createdAt: new Date().toISOString(),
    };
    await repository.saveUser(tenantId, newUser);
    toast("User account created successfully.", "success");
    loadUsers();
  }

  async function handleToggleStatus(userId: string) {
    const user = users.find((u) => u.id === userId);
    if (!user) return;
    const updated = { ...user, active: !user.active };
    await repository.saveUser(tenantId, updated);
    toast(updated.active ? "User activated." : "User deactivated.", "success");
    loadUsers();
  }

  if (loading) return <div className="p-6">Loading users…</div>;

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="User Management" subtitle={`${users.length} platform accounts configured`} />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2"><UsersTable users={users} onToggleStatus={handleToggleStatus} /></div>
        <UserForm onSave={handleCreateUser} />
      </div>
    </div>
  );
}
