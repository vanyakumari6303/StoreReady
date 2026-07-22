// ─────────────────────────────────────────────────────────────
// CRM → Notifications Adapter
// Standardizes crm reminder logs to system notification structures
// ─────────────────────────────────────────────────────────────

import { Notification } from "@/types/api";
import { CrmNotification } from "../types";

/**
 * Maps a CRM internal notification to a system Notification log context.
 */
export function mapCrmNotificationToSystem(
  crmNotif: CrmNotification,
  tenantId: string
): Partial<Notification> {
  return {
    tenant_id: tenantId,
    recipient: crmNotif.customerId,
    subject: `CRM Alert: ${crmNotif.type.replace(/_/g, " ").toUpperCase()}`,
    message: crmNotif.message,
    channel: "app",
    notification_type: crmNotif.type,
    status: "unread",
    related_entity_type: "customer",
    related_entity_id: crmNotif.customerId,
  };
}
