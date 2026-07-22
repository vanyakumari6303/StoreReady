// ─────────────────────────────────────────────────────────────
// Admin → Auth Adapter
// Integrates authentication sessions with RBAC user records
// ─────────────────────────────────────────────────────────────

import { User } from "../types";

export class AdminAuthAdapter {
  /**
   * Connects logged user context profile details.
   */
  public linkAuthProfile(user: User): { authEmail: string; authRole: string } {
    return {
      authEmail: user.email,
      authRole: user.roleId,
    };
  }
}
export const adminAuthAdapter = new AdminAuthAdapter();
