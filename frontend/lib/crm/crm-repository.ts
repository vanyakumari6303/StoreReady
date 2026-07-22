// ─────────────────────────────────────────────────────────────
// StoreReady Milestone 12 — CRM Repository (Browser-Safe)
// ─────────────────────────────────────────────────────────────

import { ICrmRepository, LoyaltyProfile, ActivityEvent } from "./types";
import { readFromStorage, writeToStorage } from "./storage";

const KEYS = {
  profiles: "storeready_crm_loyalty_v1",
  activities: "storeready_crm_activity_v1",
  history: "storeready_crm_history_v1",
};

// Browser-safe helpers
function newId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function nowISO(): string {
  return new Date().toISOString();
}

export class LocalCrmRepository implements ICrmRepository {
  private listeners: (() => void)[] = [];

  public subscribe(callback: () => void): () => void {
    this.listeners.push(callback);
    return () => this.unsubscribe(callback);
  }

  private unsubscribe(callback: () => void): void {
    this.listeners = this.listeners.filter((l) => l !== callback);
  }

  private notify(): void {
    this.listeners.forEach((l) => {
      try { l(); } catch { /* subscriber error */ }
    });
  }

  /**
   * Fetches customer CRM profile from the store.
   * Defaults to Bronze tier if not existing.
   */
  public async getProfile(customerId: string): Promise<LoyaltyProfile> {
    const store = readFromStorage<Record<string, LoyaltyProfile>>(KEYS.profiles, {});
    if (store[customerId]) {
      const p = store[customerId];
      if (!p.tags) p.tags = [];
      if (!p.reminders) p.reminders = [];
      if (!p.ledger) p.ledger = [];
      return p;
    }

    // Default Profile
    const defaultProfile: LoyaltyProfile = {
      customerId,
      tenantId: "default",
      points: 50, // Welcome points
      walletBalance: 0,
      level: "bronze",
      tags: ["New Customer"],
      reminders: [],
      ledger: [
        {
          id: newId("txn"),
          type: "credit" as const,
          amount: 50,
          date: nowISO(),
          reason: "Welcome bonus rewards points",
        },
      ],
      version: 1,
    };
    return defaultProfile;
  }

  /**
   * Saves customer profile and notifies updates.
   */
  public async saveProfile(profile: LoyaltyProfile): Promise<LoyaltyProfile> {
    const store = readFromStorage<Record<string, LoyaltyProfile>>(KEYS.profiles, {});
    const updated = { ...profile, version: (profile.version || 1) + 1 };
    store[profile.customerId] = updated;
    writeToStorage(KEYS.profiles, store);
    await this.logEvent(profile.tenantId, `Saved CRM profile for customer: ${profile.customerId}`);
    this.notify();
    return updated;
  }

  /**
   * Retrieves customer activities list.
   */
  public async getActivities(customerId: string): Promise<ActivityEvent[]> {
    const all = readFromStorage<ActivityEvent[]>(KEYS.activities, []);
    return all
      .filter((e) => e.customerId === customerId)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  /**
   * Appends customer activity event.
   */
  public async saveActivity(event: ActivityEvent): Promise<ActivityEvent> {
    const all = readFromStorage<ActivityEvent[]>(KEYS.activities, []);
    const clone = {
      ...event,
      id: event.id || newId("act"),
      timestamp: event.timestamp || nowISO(),
    };
    all.push(clone);
    writeToStorage(KEYS.activities, all);
    this.notify();
    return clone;
  }

  // ───── Audit Event ─────

  public async logEvent(_tenantId: string, details: string): Promise<void> {
    const all = readFromStorage<unknown[]>(KEYS.history, []);
    const event = {
      id: newId("cevt"),
      timestamp: nowISO(),
      details,
    };
    all.push(event);
    writeToStorage(KEYS.history, all);
  }
}

export const crmRepository = new LocalCrmRepository();
