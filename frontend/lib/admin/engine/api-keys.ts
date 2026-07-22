// ─────────────────────────────────────────────────────────────
// Admin Engine API Keys Manager
// Handles credentials rotation and allowed IP lists validations
// ─────────────────────────────────────────────────────────────

import { ApiKey } from "../types";

export class AdminApiKeysManager {
  /**
   * Evaluates if key remains active, non-expired, and matches IP bounds.
   */
  public isValid(key: ApiKey, requestIp: string): boolean {
    if (!key.active) return false;
    
    if (key.expiresAt) {
      const expiry = new Date(key.expiresAt).getTime();
      if (Date.now() > expiry) return false;
    }

    if (key.allowedIPs.length > 0 && !key.allowedIPs.includes(requestIp)) {
      return false;
    }

    return true;
  }
}
export const adminApiKeysManager = new AdminApiKeysManager();
