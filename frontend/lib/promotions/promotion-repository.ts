// ─────────────────────────────────────────────────────────────
// StoreReady Milestone 12 — Promotions Repository (Adopted)
// ─────────────────────────────────────────────────────────────

import {
  Promotion,
  PromotionHistory,
  IPromotionRepository,
  PromotionStatus,
  AuditAction,
} from "./types";
import { readFromStorage, writeToStorage, newId, nowISO } from "@/lib/browser-storage";
import { generateRandomCode, deepClone } from "./engine/helpers";
import { ALLOWED_STATUS_TRANSITIONS } from "./engine/constants";
import { promotionEventBus } from "./events";

export class LocalPromotionRepository implements IPromotionRepository {
  private promoKey = "storeready_promotions_v1";
  private historyKey = "storeready_promotion_history_v1";
  private listeners: (() => void)[] = [];

  public subscribe(callback: () => void): () => void {
    this.listeners.push(callback);
    return () => this.unsubscribe(callback);
  }

  public unsubscribe(callback: () => void): void {
    this.listeners = this.listeners.filter((l) => l !== callback);
  }

  private notify() {
    this.listeners.forEach((l) => {
      try {
        l();
      } catch (e) {
        console.error("Listener notification failed", e);
      }
    });
  }

  public async getAll(tenantId: string): Promise<Promotion[]> {
    const list = readFromStorage<Promotion[]>(this.promoKey, []);
    return list.filter((p) => p.tenantId === tenantId);
  }

  public async getById(tenantId: string, id: string): Promise<Promotion | null> {
    const list = await this.getAll(tenantId);
    return list.find((p) => p.id === id) || null;
  }

  public async save(tenantId: string, promo: Promotion): Promise<Promotion> {
    const all = readFromStorage<Promotion[]>(this.promoKey, []);
    const clone = deepClone(promo);
    clone.tenantId = tenantId;
    clone.updatedAt = nowISO();

    const existingIdx = all.findIndex((p) => p.id === clone.id && p.tenantId === tenantId);
    let action: AuditAction = "CREATED";

    if (existingIdx !== -1) {
      action = "UPDATED";
      const oldStatus = all[existingIdx].status;
      if (oldStatus !== clone.status) {
        const allowed = ALLOWED_STATUS_TRANSITIONS[oldStatus] || [];
        if (!allowed.includes(clone.status)) {
          throw new Error(`Invalid state transition: ${oldStatus} -> ${clone.status}`);
        }
        if (clone.status === "paused") action = "PAUSED";
        if (clone.status === "running") action = "ACTIVATED";
        if (clone.status === "archived") action = "ARCHIVED";
      }
      clone.version = (all[existingIdx].version || 1) + 1;
      all[existingIdx] = clone;

      promotionEventBus.emit("PROMOTION_UPDATED", tenantId, { id: clone.id, name: clone.name });
    } else {
      clone.createdAt = nowISO();
      clone.version = 1;
      clone.timesRedeemed = 0;
      all.push(clone);

      promotionEventBus.emit("PROMOTION_CREATED", tenantId, { id: clone.id, name: clone.name });
    }

    writeToStorage(this.promoKey, all);
    await this.logEvent(tenantId, clone.id, action, `${action} promotion details: ${clone.name}`);
    this.notify();
    return clone;
  }

  public async delete(tenantId: string, id: string): Promise<boolean> {
    try {
      const promo = await this.getById(tenantId, id);
      if (!promo) return false;
      
      if (promo.status === "archived") return true;

      promo.status = "archived";
      await this.save(tenantId, promo);
      await this.logEvent(tenantId, id, "DELETED", `Soft deleted (archived) promotion: ${promo.name}`);
      
      promotionEventBus.emit("PROMOTION_ARCHIVED", tenantId, { id, name: promo.name });
      this.notify();
      return true;
    } catch {
      return false;
    }
  }

  public async archive(tenantId: string, id: string): Promise<Promotion> {
    const promo = await this.getById(tenantId, id);
    if (!promo) throw new Error("Promotion not found.");
    promo.status = "archived";
    return this.save(tenantId, promo);
  }

  public async duplicate(tenantId: string, id: string): Promise<Promotion> {
    const source = await this.getById(tenantId, id);
    if (!source) throw new Error("Promotion source not found.");

    const clone = deepClone(source);
    clone.id = newId(clone.isCoupon ? "coupon" : "promo");
    clone.name = `${source.name} (Copy)`;
    if (clone.code) {
      clone.code = clone.code + "-COPY";
    }
    clone.status = "draft";
    clone.timesRedeemed = 0;
    clone.createdAt = nowISO();
    clone.updatedAt = nowISO();
    clone.version = 1;

    const all = readFromStorage<Promotion[]>(this.promoKey, []);
    all.push(clone);
    writeToStorage(this.promoKey, all);

    await this.logEvent(tenantId, clone.id, "DUPLICATED", `Duplicated campaign from source: ${source.id}`);
    promotionEventBus.emit("PROMOTION_CREATED", tenantId, { id: clone.id, name: clone.name });
    this.notify();
    return clone;
  }

  public async toggleStatus(tenantId: string, id: string): Promise<Promotion> {
    const promo = await this.getById(tenantId, id);
    if (!promo) throw new Error("Promotion not found.");

    const current = promo.status;
    let next: PromotionStatus = "paused";
    if (current === "paused") {
      next = "running";
    } else if (current === "running") {
      next = "paused";
    } else if (current === "draft") {
      next = "running";
    } else {
      throw new Error(`Cannot toggle status in state: ${current}`);
    }

    promo.status = next;
    return this.save(tenantId, promo);
  }

  public async getHistory(tenantId: string, promoId?: string): Promise<PromotionHistory[]> {
    const list = readFromStorage<PromotionHistory[]>(this.historyKey, []);
    const tenantPromotions = await this.getAll(tenantId);
    const promoIds = new Set(tenantPromotions.map((p) => p.id));
    
    let filtered = list.filter((h) => promoIds.has(h.promotionId));
    if (promoId) {
      filtered = filtered.filter((h) => h.promotionId === promoId);
    }
    return filtered.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  public async logEvent(
    tenantId: string,
    promoId: string,
    action: AuditAction,
    details: string
  ): Promise<void> {
    const list = readFromStorage<PromotionHistory[]>(this.historyKey, []);
    const event: PromotionHistory = {
      id: newId("evt"),
      promotionId: promoId,
      action,
      timestamp: nowISO(),
      details,
      createdBy: "System Administrator",
    };
    list.push(event);
    writeToStorage(this.historyKey, list);
  }

  public generateCoupon(prefix: string, length: number): string {
    return generateRandomCode(prefix, length);
  }

  public async exportJson(tenantId: string): Promise<string> {
    const list = await this.getAll(tenantId);
    const history = await this.getHistory(tenantId);
    const backup = {
      exportVersion: 1,
      tenantId,
      exportedAt: nowISO(),
      promotions: list,
      history,
    };
    return JSON.stringify(backup, null, 2);
  }

  public async importJson(tenantId: string, data: string): Promise<boolean> {
    try {
      const payload = JSON.parse(data);
      if (!payload || typeof payload.exportVersion !== "number" || !Array.isArray(payload.promotions)) {
        throw new Error("Invalid import payload structure.");
      }

      const incomingPromos: Promotion[] = payload.promotions;
      const allPromos = readFromStorage<Promotion[]>(this.promoKey, []);
      
      const filteredPromos = allPromos.filter((p) => p.tenantId !== tenantId);

      incomingPromos.forEach((p) => {
        if (!p.id || !p.name || !p.type || !p.status) {
          throw new Error(`Malformed promotion: ${p.id || "unknown ID"}`);
        }
        p.tenantId = tenantId;
        filteredPromos.push(p);
      });

      writeToStorage(this.promoKey, filteredPromos);

      if (Array.isArray(payload.history)) {
        const incomingHistory: PromotionHistory[] = payload.history;
        const allHistory = readFromStorage<PromotionHistory[]>(this.historyKey, []);
        const promoIds = new Set(incomingPromos.map((p) => p.id));
        const filteredHistory = allHistory.filter((h) => !promoIds.has(h.promotionId));
        incomingHistory.forEach((h) => {
          filteredHistory.push(h);
        });
        writeToStorage(this.historyKey, filteredHistory);
      }

      await this.logEvent(
        tenantId,
        "import_action",
        "IMPORTED",
        `Successfully imported ${incomingPromos.length} promotions from catalog backup JSON.`
      );
      this.notify();
      return true;
    } catch (e: unknown) {
      console.error("Import failed", e instanceof Error ? e.message : e);
      throw new Error(`Schema validation error: ${e instanceof Error ? e.message : "Unknown error"}`);
    }
  }

  public getBenchmarkSuite(): unknown {
    return null;
  }
}

export const promotionRepository = new LocalPromotionRepository();
