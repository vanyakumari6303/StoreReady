// ─────────────────────────────────────────────────────────────
// Admin → Notification Adapter
// Dispatches system security logs notifications
// ─────────────────────────────────────────────────────────────

export class AdminNotificationAdapter {
  /**
   * Tracks and alerts critical operations logs.
   */
  public triggerSecurityAlert(actionName: string): boolean {
    console.warn(`[SECURITY ALERT]: Critical Admin Action Executed: ${actionName}`);
    return true;
  }
}
export const adminNotificationAdapter = new AdminNotificationAdapter();
