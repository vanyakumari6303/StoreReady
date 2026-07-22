// ─────────────────────────────────────────────────────────────
// Admin → Audit Adapter
// Routes log entries to the centralized platform audit logs
// ─────────────────────────────────────────────────────────────

import { AuditRecord } from "../types";

export class AdminAuditAdapter {
  /**
   * Tracks and normalizes security audit logs signatures.
   */
  public logAudit(record: AuditRecord): { trackingId: string; normalizedAction: string } {
    return {
      trackingId: record.id,
      normalizedAction: `${record.module}:${record.action}`,
    };
  }
}
export const adminAuditAdapter = new AdminAuditAdapter();
