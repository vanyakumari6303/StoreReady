// ─────────────────────────────────────────────────────────────
// Admin Engine Users Management
// Coordinates user lifecycle activation rules
// ─────────────────────────────────────────────────────────────

import { User } from "../types";

export class AdminUsersManager {
  /**
   * Disables user logins blockages.
   */
  public deactivateUser(user: User): User {
    return {
      ...user,
      active: false,
    };
  }
}
export const adminUsersManager = new AdminUsersManager();
