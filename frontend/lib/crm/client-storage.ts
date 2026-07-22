// ─────────────────────────────────────────────────────────────
// StoreReady — CRM Browser-Safe Storage (localStorage-based)
// Replaces DI-dependent storage.ts for use in client components
// ─────────────────────────────────────────────────────────────
"use client";

import { LoyaltyProfile, ActivityEvent, ActivityEventType } from "./types";

const LOYALTY_KEY = "storeready_crm_loyalty_v1";
const ACTIVITY_KEY = "storeready_crm_activity_v1";

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    // Support both plain arrays/objects and envelope format { data: ... }
    if (parsed && typeof parsed === "object" && "data" in parsed) {
      return parsed.data as T;
    }
    return parsed as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify({ version: 1, data: value, updatedAt: new Date().toISOString() }));
  } catch {
    // Silently ignore storage quota errors
  }
}

export function getCRMProfile(customerId: string): LoyaltyProfile {
  const all = safeRead<LoyaltyProfile[]>(LOYALTY_KEY, []);
  return (
    all.find((p) => p.customerId === customerId) ?? {
      customerId,
      tenantId: "default",
      points: 0,
      walletBalance: 0,
      level: "bronze",
      tags: [],
      reminders: [],
      ledger: [],
      version: 1,
    }
  );
}

export function saveCRMProfile(customerId: string, profile: LoyaltyProfile): void {
  const all = safeRead<LoyaltyProfile[]>(LOYALTY_KEY, []);
  const idx = all.findIndex((p) => p.customerId === customerId);
  if (idx >= 0) {
    all[idx] = profile;
  } else {
    all.push(profile);
  }
  safeWrite(LOYALTY_KEY, all);
}

export function updateTags(customerId: string, tags: string[]): void {
  const profile = getCRMProfile(customerId);
  saveCRMProfile(customerId, { ...profile, tags });
}

export function getActivities(customerId: string): ActivityEvent[] {
  const all = safeRead<ActivityEvent[]>(ACTIVITY_KEY, []);
  return all.filter((e) => e.customerId === customerId);
}

export function appendActivity(
  customerId: string,
  type: ActivityEventType,
  metadata?: Record<string, unknown>
): void {
  const all = safeRead<ActivityEvent[]>(ACTIVITY_KEY, []);
  const event: ActivityEvent = {
    id: `act_${Math.random().toString(36).substring(2, 11).toUpperCase()}`,
    customerId,
    type,
    timestamp: new Date().toISOString(),
    metadata,
  };
  all.push(event);
  safeWrite(ACTIVITY_KEY, all);
}

export function addReminder(customerId: string, title: string, dueDate: string): void {
  const profile = getCRMProfile(customerId);
  const reminder = {
    id: `rem_${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
    title,
    dueDate,
    completed: false,
    createdAt: new Date().toISOString(),
  };
  saveCRMProfile(customerId, {
    ...profile,
    reminders: [...(profile.reminders ?? []), reminder],
  });
}

export function completeReminder(customerId: string, reminderId: string): void {
  const profile = getCRMProfile(customerId);
  saveCRMProfile(customerId, {
    ...profile,
    reminders: profile.reminders.map((r) =>
      r.id === reminderId ? { ...r, completed: true } : r
    ),
  });
}
