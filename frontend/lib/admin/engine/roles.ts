// ─────────────────────────────────────────────────────────────
// Admin Engine Roles Registry
// Handles defaults configurations roles
// ─────────────────────────────────────────────────────────────

import { Role } from "../types";

export class AdminRolesRegistry {
  /**
   * Evaluates if a role is a system immutable role.
   */
  public isSystemRole(role: Role): boolean {
    return role.systemRole;
  }
}
export const adminRolesRegistry = new AdminRolesRegistry();
