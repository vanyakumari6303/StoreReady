"use client";

import React, { useState, useEffect } from "react";
import { PageHeader, useToast } from "@/components/ui";
import { LocalAdminRepository } from "@/lib/admin/admin-repository";
import type { Role } from "@/lib/admin/types";
import RolesTable from "@/components/admin/RolesTable";
import PermissionsMatrix from "@/components/admin/PermissionsMatrix";

const repository = new LocalAdminRepository();

export default function RolesPage() {
  const { toast } = useToast();
  const [roles, setRoles] = useState<Role[]>([]);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [loading, setLoading] = useState(true);
  const tenantId = typeof window !== "undefined" ? localStorage.getItem("auth_tenant") || "default" : "default";

  useEffect(() => { loadRoles(); }, []);

  async function loadRoles() {
    try {
      setLoading(true);
      const data = await repository.getRoles(tenantId);
      setRoles(data);
    } catch { toast("Failed to load roles.", "error"); }
    finally { setLoading(false); }
  }

  async function handlePermissionToggle(roleId: string, permission: string) {
    const role = roles.find((r) => r.id === roleId);
    if (!role) return;
    const updated: Role = {
      ...role,
      permissions: role.permissions.includes(permission)
        ? role.permissions.filter((p) => p !== permission)
        : [...role.permissions, permission],
    };
    await repository.saveRole(tenantId, updated);
    toast(`Permission ${role.permissions.includes(permission) ? "revoked" : "granted"}.`, "success");
    loadRoles();
  }

  if (loading) return <div className="p-6">Loading roles…</div>;

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="Roles & Permissions" subtitle={`${roles.length} RBAC roles configured`} />
      <RolesTable roles={roles} selectedRoleId={selectedRole?.id} onSelect={(r: Role) => setSelectedRole(r)} />
      {selectedRole && (
        <PermissionsMatrix
          selectedPermissions={selectedRole.permissions}
          onChange={async (updatedPermissions: string[]) => {
            const updated: Role = {
              ...selectedRole,
              permissions: updatedPermissions,
            };
            await repository.saveRole(tenantId, updated);
            setSelectedRole(updated);
            toast("Permissions updated successfully.", "success");
            loadRoles();
          }}
        />
      )}
    </div>
  );
}
