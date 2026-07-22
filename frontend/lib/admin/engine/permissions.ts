// ─────────────────────────────────────────────────────────────
// Admin Engine Permissions Registry
// Stores default standard module permissions mappings
// ─────────────────────────────────────────────────────────────

import { Permission } from "../types";

export class AdminPermissionsRegistry {
  private permissions: Permission[] = [
    { id: "pos:read", module: "pos", action: "read" },
    { id: "pos:create", module: "pos", action: "create" },
    { id: "finance:read", module: "finance", action: "read" },
    { id: "reporting:read", module: "reporting", action: "read" },
  ];

  public getAll(): Permission[] {
    return [...this.permissions];
  }
}
export const adminPermissionsRegistry = new AdminPermissionsRegistry();
