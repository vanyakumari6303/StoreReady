/**
 * StoreReady CRM Notification Center — lib/crm/notifications.ts
 *
 * Stores in-app CRM alerts (tier upgrades, wallet credits, birthdays,
 * reminders due, points conversions) in localStorage.
 * Key: storeready_crm_notifications_v1
 *
 * Future: Swap this file to post to /notifications/ backend endpoint.
 */

import { CrmNotification, CrmNotificationType } from "./types";

const NOTIF_KEY = "storeready_crm_notifications_v1";

function readStore(): CrmNotification[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(NOTIF_KEY) || "[]");
  } catch {
    return [];
  }
}

function writeStore(notifs: CrmNotification[]) {
  if (typeof window === "undefined") return;
  // Keep only last 100 notifications to prevent unbounded growth
  const trimmed = notifs.slice(-100);
  localStorage.setItem(NOTIF_KEY, JSON.stringify(trimmed));
}

// ─── Public API ────────────────────────────────────────────────────────────

export function getCrmNotifications(): CrmNotification[] {
  return readStore().slice().reverse(); // Newest first
}

export function getUnreadCount(): number {
  return readStore().filter((n) => !n.read).length;
}

export function markAllRead() {
  const notifs = readStore().map((n) => ({ ...n, read: true }));
  writeStore(notifs);
}

export function markNotificationRead(id: string) {
  const notifs = readStore().map((n) => (n.id === id ? { ...n, read: true } : n));
  writeStore(notifs);
}

export function clearAllNotifications() {
  writeStore([]);
}

export function addCrmNotification(
  type: CrmNotificationType,
  customerId: string,
  customerName: string,
  message: string,
  emoji: string
) {
  const notif: CrmNotification = {
    id: `crm-notif-${Math.random().toString(36).substring(2, 11)}`,
    type,
    customerId,
    customerName,
    message,
    emoji,
    timestamp: new Date().toISOString(),
    read: false,
  };

  const existing = readStore();
  writeStore([...existing, notif]);
  return notif;
}

// ─── Trigger Helpers ─────────────────────────────────────────────────────

export function notifyTierUpgrade(
  customerId: string,
  customerName: string,
  newTierLabel: string,
  stars: string
) {
  addCrmNotification(
    "tier_upgrade",
    customerId,
    customerName,
    `${customerName} upgraded to ${stars} ${newTierLabel}`,
    "🎉"
  );
}

export function notifyWalletCredited(
  customerId: string,
  customerName: string,
  amount: number
) {
  addCrmNotification(
    "wallet_credited",
    customerId,
    customerName,
    `₹${amount.toLocaleString("en-IN")} Store Credit added to ${customerName}'s wallet`,
    "💳"
  );
}

export function notifyPointsConverted(
  customerId: string,
  customerName: string,
  pointsRedeemed: number,
  creditsEarned: number
) {
  addCrmNotification(
    "points_converted",
    customerId,
    customerName,
    `${customerName} redeemed ${pointsRedeemed} points for ₹${creditsEarned} store credits`,
    "⚡"
  );
}

export function notifyBirthdayToday(customerId: string, customerName: string) {
  addCrmNotification(
    "birthday",
    customerId,
    customerName,
    `🎂 Birthday today — ${customerName}! Consider sending a discount code.`,
    "🎂"
  );
}

export function notifyReminderDue(
  customerId: string,
  customerName: string,
  reminderTitle: string
) {
  addCrmNotification(
    "reminder_due",
    customerId,
    customerName,
    `Follow-up due today for ${customerName}: "${reminderTitle}"`,
    "🔔"
  );
}

// ─── Batch Checks ────────────────────────────────────────────────────────────
// Call on page load to check birthdays and reminders due today across all customers.

export function checkBirthdaysAndReminders(
  customers: { id: string; name: string }[],
  profiles: Record<string, { birthday?: string; reminders?: { title: string; dueDate: string; completed: boolean }[] }>
) {
  const todayStr = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
  const todayMMDD = todayStr.slice(5); // MM-DD for birthday matching

  customers.forEach((c) => {
    const profile = profiles[c.id];
    if (!profile) return;

    // Birthday check — compare MM-DD portion only
    if (profile.birthday) {
      const birthdayMMDD = profile.birthday.slice(5, 10); // MM-DD
      if (birthdayMMDD === todayMMDD) {
        // Only fire once per day — check if already notified today
        const existing = readStore();
        const alreadyFired = existing.some(
          (n) => n.type === "birthday" && n.customerId === c.id && n.timestamp.slice(0, 10) === todayStr
        );
        if (!alreadyFired) {
          notifyBirthdayToday(c.id, c.name);
        }
      }
    }

    // Reminders due today
    profile.reminders?.forEach((rem) => {
      if (!rem.completed && rem.dueDate === todayStr) {
        const existing = readStore();
        const alreadyFired = existing.some(
          (n) =>
            n.type === "reminder_due" &&
            n.customerId === c.id &&
            n.message.includes(rem.title) &&
            n.timestamp.slice(0, 10) === todayStr
        );
        if (!alreadyFired) {
          notifyReminderDue(c.id, c.name, rem.title);
        }
      }
    });
  });
}
