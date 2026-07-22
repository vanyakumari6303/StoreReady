// ─────────────────────────────────────────────────────────────
// StoreReady Admin — Enterprise License Manager
// Tracks plan types, usage limits, and feature entitlements
// ─────────────────────────────────────────────────────────────

import { readFromStorage, writeToStorage } from "../storage";

const LICENSE_STORE_KEY = "storeready_admin_licenses_v1";

export type LicensePlan = "trial" | "starter" | "professional" | "enterprise" | "custom";

export interface LicenseLimits {
  maxUsers: number;
  maxStores: number;
  maxApiCallsPerDay: number;
  maxStorageGb: number;
  maxPosRegisters: number;
  modulesEnabled: string[];
}

export interface LicenseRecord {
  id: string;
  tenantId: string;
  plan: LicensePlan;
  limits: LicenseLimits;
  expiresAt: string;
  isActive: boolean;
  createdAt: string;
}

export interface LicenseUsage {
  tenantId: string;
  activeUsers: number;
  activeStores: number;
  apiCallsToday: number;
  storageUsedGb: number;
  posRegisters: number;
  recordedAt: string;
}

export interface ILicenseManager {
  issueLicense(tenantId: string, plan: LicensePlan, expiresAt: string): Promise<LicenseRecord>;
  getLicense(tenantId: string): Promise<LicenseRecord | null>;
  checkLimit(tenantId: string, resource: keyof LicenseLimits, currentValue: number): Promise<{ allowed: boolean; limit: number }>;
  updateUsage(tenantId: string, usage: Partial<LicenseUsage>): Promise<void>;
  getUsage(tenantId: string): Promise<LicenseUsage | null>;
}

const PLAN_LIMITS: Record<LicensePlan, LicenseLimits> = {
  trial:        { maxUsers: 5,  maxStores: 1,  maxApiCallsPerDay: 500,   maxStorageGb: 1,   maxPosRegisters: 1,  modulesEnabled: ["dashboard", "inventory", "pos"] },
  starter:      { maxUsers: 25, maxStores: 3,  maxApiCallsPerDay: 5000,  maxStorageGb: 10,  maxPosRegisters: 5,  modulesEnabled: ["dashboard", "inventory", "pos", "customers", "reports"] },
  professional: { maxUsers: 100,maxStores: 10, maxApiCallsPerDay: 50000, maxStorageGb: 100, maxPosRegisters: 25, modulesEnabled: ["dashboard", "inventory", "pos", "customers", "reports", "finance", "promotions", "hrm"] },
  enterprise:   { maxUsers: 9999,maxStores: 999,maxApiCallsPerDay: 999999,maxStorageGb: 9999,maxPosRegisters: 999,modulesEnabled: ["*"] },
  custom:       { maxUsers: 0,  maxStores: 0,  maxApiCallsPerDay: 0,    maxStorageGb: 0,   maxPosRegisters: 0,  modulesEnabled: [] },
};

export class LicenseManager implements ILicenseManager {
  private getLicenses(): LicenseRecord[] {
    return readFromStorage<LicenseRecord[]>(LICENSE_STORE_KEY, []);
  }

  private getUsageStore(): LicenseUsage[] {
    return readFromStorage<LicenseUsage[]>(`${LICENSE_STORE_KEY}_usage`, []);
  }

  public async issueLicense(tenantId: string, plan: LicensePlan, expiresAt: string): Promise<LicenseRecord> {
    const licenses = this.getLicenses().filter((l) => l.tenantId !== tenantId);
    const record: LicenseRecord = {
      id: `lic_${Date.now()}`,
      tenantId,
      plan,
      limits: PLAN_LIMITS[plan],
      expiresAt,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    licenses.push(record);
    writeToStorage(LICENSE_STORE_KEY, licenses);
    return record;
  }

  public async getLicense(tenantId: string): Promise<LicenseRecord | null> {
    return this.getLicenses().find((l) => l.tenantId === tenantId && l.isActive) || null;
  }

  public async checkLimit(tenantId: string, resource: keyof LicenseLimits, currentValue: number): Promise<{ allowed: boolean; limit: number }> {
    const license = await this.getLicense(tenantId);
    if (!license) return { allowed: false, limit: 0 };

    const limit = license.limits[resource];
    if (typeof limit !== "number") return { allowed: true, limit: 0 };

    return { allowed: currentValue < (limit as number), limit: limit as number };
  }

  public async updateUsage(tenantId: string, usage: Partial<LicenseUsage>): Promise<void> {
    const usages = this.getUsageStore().filter((u) => u.tenantId !== tenantId);
    const existing = this.getUsageStore().find((u) => u.tenantId === tenantId) || {
      tenantId,
      activeUsers: 0,
      activeStores: 0,
      apiCallsToday: 0,
      storageUsedGb: 0,
      posRegisters: 0,
      recordedAt: new Date().toISOString(),
    };
    usages.push({ ...existing, ...usage, tenantId, recordedAt: new Date().toISOString() });
    writeToStorage(`${LICENSE_STORE_KEY}_usage`, usages);
  }

  public async getUsage(tenantId: string): Promise<LicenseUsage | null> {
    return this.getUsageStore().find((u) => u.tenantId === tenantId) || null;
  }
}

export const defaultLicenseManager = new LicenseManager();
