// ─────────────────────────────────────────────────────────────
// Admin Engine Store assignments Manager
// Coordinates branch isolation bounds per user profile
// ─────────────────────────────────────────────────────────────

import { User } from "../types";

export class AdminStoresManager {
  /**
   * Confirms if cashier is assigned to requested retail outlet location.
   */
  public hasStoreAccess(user: User, storeId: string): boolean {
    return user.stores.includes(storeId);
  }
}
export const adminStoresManager = new AdminStoresManager();
