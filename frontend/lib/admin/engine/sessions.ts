// ─────────────────────────────────────────────────────────────
// Admin Engine Sessions Management
// Checks active/expired session tokens boundaries
// ─────────────────────────────────────────────────────────────

import { UserSession } from "../types";

export class AdminSessionsManager {
  /**
   * Evaluates if session exceeds active timeout.
   */
  public isExpired(session: UserSession, timeoutHours: number = 8): boolean {
    const loginTime = new Date(session.loginAt).getTime();
    const expiryTime = loginTime + timeoutHours * 60 * 60 * 1000;
    return Date.now() > expiryTime || !session.active;
  }
}
export const adminSessionsManager = new AdminSessionsManager();
