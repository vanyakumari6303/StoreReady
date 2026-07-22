// ─────────────────────────────────────────────────────────────
// Admin Engine Audit Logger
// Resolves audit record logs severity levels
// ─────────────────────────────────────────────────────────────

import { AuditRecord, AdminSeverity } from "../types";

export class AdminAuditLogger {
  /**
   * Translates action names to default severity.
   */
  public getSeverity(actionName: string): AdminSeverity {
    if (actionName.includes("disabled") || actionName.includes("revoked")) {
      return "WARNING";
    }
    if (actionName.includes("security") || actionName.includes("password")) {
      return "SECURITY";
    }
    return "INFO";
  }
}
export const adminAuditLogger = new AdminAuditLogger();
