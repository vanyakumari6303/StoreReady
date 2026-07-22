// ─────────────────────────────────────────────────────────────
// StoreReady — CRM Repository (Browser-Safe, localStorage-based)
// Replaces DI-based crm-repository.ts for client component use
// ─────────────────────────────────────────────────────────────
"use client";

import { ICrmRepository, LoyaltyProfile, ActivityEvent, ActivityEventType } from "./types";

const KEYS = {
  profiles: "storeready_crm_loyalty_v1",
  activities: "storeready_crm_activity_v1",
  history: "storeready_crm_history_v1",
};

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    // Support both envelope format { data: ... } and raw format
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
    localStorage.setItem(
      key,
      JSON.stringify({ version: 1, data: value, updatedAt: new Date().toISOString() })
    );
  } catch {
    // Silently ignore storage quota errors
  }
}

function newId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).substring(2, 11).toUpperCase()}`;
}

export class LocalCrmRepository implements ICrmRepository {
  private listeners: (() => void)[] = [];

  public subscribe(callback: () => void): () => void {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== callback);
    };
  }

  private notify(): void {
    this.listeners.forEach((l) => {
      try { l(); } catch { /* noop */ }
    });
  }

  public async getProfile(customerId: string): Promise<LoyaltyProfile> {
    const store = safeRead<Record<string, LoyaltyProfile>>(KEYS.profiles, {});
    if (store[customerId]) {
      const p = store[customerId];
      if (!p.tags) p.tags = [];
      if (!p.reminders) p.reminders = [];
      if (!p.ledger) p.ledger = [];
      return p;
    }

    // Default profile with welcome bonus
    return {
      customerId,
      tenantId: "default",
      points: 50,
      walletBalance: 0,
      level: "bronze",
      tags: ["New Customer"],
      reminders: [],
      ledger: [
        {
          id: newId("txn"),
          type: "credit",
          amount: 50,
          date: new Date().toISOString(),
          reason: "Welcome bonus rewards points",
        },
      ],
      version: 1,
    };
  }

  public async saveProfile(profile: LoyaltyProfile): Promise<LoyaltyProfile> {
    const store = safeRead<Record<string, LoyaltyProfile>>(KEYS.profiles, {});
    const updated = { ...profile, version: (profile.version || 1) + 1 };
    store[profile.customerId] = updated;
    safeWrite(KEYS.profiles, store);
    await this.logEvent(profile.tenantId, `Saved CRM profile for customer: ${profile.customerId}`);
    this.notify();
    return updated;
  }

  public async getActivities(customerId: string): Promise<ActivityEvent[]> {
    const all = safeRead<ActivityEvent[]>(KEYS.activities, []);
    return all
      .filter((e) => e.customerId === customerId)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  public async saveActivity(event: ActivityEvent): Promise<ActivityEvent> {
    const all = safeRead<ActivityEvent[]>(KEYS.activities, []);
    const clone = {
      ...event,
      id: event.id || newId("act"),
      timestamp: event.timestamp || new Date().toISOString(),
    };
    all.push(clone);
    safeWrite(KEYS.activities, all);
    this.notify();
    return clone;
  }

  public async logEvent(_tenantId: string, details: string): Promise<void> {
    const all = safeRead<unknown[]>(KEYS.history, []);
    all.push({ id: newId("cevt"), timestamp: new Date().toISOString(), details });
    safeWrite(KEYS.history, all);
  }
}

/** Singleton browser-safe CRM repository */
export const crmRepository = new LocalCrmRepository();
