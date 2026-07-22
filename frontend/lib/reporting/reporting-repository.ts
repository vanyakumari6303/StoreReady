// ─────────────────────────────────────────────────────────────
// StoreReady Milestone 14 — Reporting Repository (Adopted)
// ─────────────────────────────────────────────────────────────

import { IReportingRepository, DashboardSnapshot, DashboardType, DashboardFilters } from "./types";
import { readFromStorage, writeToStorage, newId, nowISO } from "@/lib/browser-storage";

const KEY = "storeready_reporting_snapshots_v1";

export class LocalReportingRepository implements IReportingRepository {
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
      try {
        l();
      } catch (e) {
        console.error("Reporting Repository subscriber notification failed", e);
      }
    });
  }

  /**
   * Retrieves matching cached snapshot if not expired.
   */
  public async getSnapshot(
    tenantId: string,
    type: DashboardType,
    filters: DashboardFilters
  ): Promise<DashboardSnapshot | null> {
    const all = readFromStorage<DashboardSnapshot[]>(KEY, []);
    const match = all.find(
      (s) =>
        s.tenantId === tenantId &&
        s.dashboardType === type &&
        JSON.stringify(s.filters) === JSON.stringify(filters)
    );

    if (match) {
      const now = Date.now();
      const expiry = new Date(match.expiresAt).getTime();
      if (now < expiry) {
        return match; // Cache Hit!
      }
    }
    return null; // Cache Miss or Expired
  }

  /**
   * Saves snapshot cache entries.
   */
  public async saveSnapshot(
    tenantId: string,
    snapshot: DashboardSnapshot
  ): Promise<DashboardSnapshot> {
    const all = readFromStorage<DashboardSnapshot[]>(KEY, []);
    const idx = all.findIndex(
      (s) =>
        s.tenantId === tenantId &&
        s.dashboardType === snapshot.dashboardType &&
        JSON.stringify(s.filters) === JSON.stringify(snapshot.filters)
    );

    const updated = { ...snapshot, id: snapshot.id || newId("snap") };

    if (idx >= 0) {
      all[idx] = updated;
    } else {
      all.push(updated);
    }

    writeToStorage(KEY, all);
    this.notify();
    return updated;
  }

  /**
   * Clears dashboard cache snapshots.
   */
  public async clearCache(tenantId: string): Promise<void> {
    const all = readFromStorage<DashboardSnapshot[]>(KEY, []);
    const filtered = all.filter((s) => s.tenantId !== tenantId);
    writeToStorage(KEY, filtered);
    this.notify();
  }

  public getBenchmarkSuite(): unknown {
    return null;
  }
}

export const reportingRepository = new LocalReportingRepository();
