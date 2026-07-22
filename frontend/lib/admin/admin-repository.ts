// ─────────────────────────────────────────────────────────────
// StoreReady Milestone 15 — Administration Repository (Adopted)
// ─────────────────────────────────────────────────────────────

import { IAdminRepository, User, Role, UserSession, ApiKey, AuditRecord, FeatureFlag } from "./types";
import { readFromStorage, writeToStorage, newId, nowISO } from "@/lib/browser-storage";

const KEYS = {
  users: "storeready_admin_users_v1",
  roles: "storeready_admin_roles_v1",
  sessions: "storeready_admin_sessions_v1",
  apikeys: "storeready_admin_apikeys_v1",
  audit: "storeready_admin_audit_v1",
};

export class LocalAdminRepository implements IAdminRepository {
  private listeners: (() => void)[] = [];

  constructor() {
    this.seedDefaultRoles("default");
    this.seedDefaultUsers("default");
  }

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
        console.error("Admin Repository subscriber notification failed", e);
      }
    });
  }

  private seedDefaultRoles(tenantId: string) {
    if (typeof window === "undefined") return;
    const all = readFromStorage<Role[]>(KEYS.roles, []);
    if (all.length === 0) {
      const defaults: Role[] = [
        {
          id: "role_admin",
          tenantId,
          name: "Administrator",
          permissions: ["*:*"], // Superuser wildcard
          systemRole: true,
        },
        {
          id: "role_cashier",
          tenantId,
          name: "Cashier",
          permissions: ["pos:read", "pos:create"],
          systemRole: true,
        },
        {
          id: "role_auditor",
          tenantId,
          name: "Auditor",
          permissions: ["finance:read", "reporting:read"],
          systemRole: true,
        },
      ];
      writeToStorage(KEYS.roles, defaults);
    }
  }

  private seedDefaultUsers(tenantId: string) {
    if (typeof window === "undefined") return;
    const all = readFromStorage<User[]>(KEYS.users, []);
    if (all.length === 0) {
      const defaults: User[] = [
        {
          id: "user_super_admin",
          tenantId,
          name: "Vanya Kumari",
          email: "admin@storeready.com",
          roleId: "role_admin",
          active: true,
          stores: ["store_01", "store_02"],
          createdAt: nowISO(),
        },
      ];
      writeToStorage(KEYS.users, defaults);
    }
  }

  // ───── Users ─────

  public async getUsers(tenantId: string): Promise<User[]> {
    const all = readFromStorage<User[]>(KEYS.users, []);
    return all.filter((u) => u.tenantId === tenantId);
  }

  public async saveUser(tenantId: string, user: User): Promise<User> {
    const all = readFromStorage<User[]>(KEYS.users, []);
    const idx = all.findIndex((u) => u.id === user.id);
    if (idx >= 0) {
      all[idx] = user;
    } else {
      all.push(user);
    }
    writeToStorage(KEYS.users, all);
    this.notify();
    return user;
  }

  // ───── Roles ─────

  public async getRoles(tenantId: string): Promise<Role[]> {
    const all = readFromStorage<Role[]>(KEYS.roles, []);
    return all.filter((r) => r.tenantId === tenantId);
  }

  public async saveRole(tenantId: string, role: Role): Promise<Role> {
    const all = readFromStorage<Role[]>(KEYS.roles, []);
    const idx = all.findIndex((r) => r.id === role.id);
    if (idx >= 0) {
      all[idx] = role;
    } else {
      all.push(role);
    }
    writeToStorage(KEYS.roles, all);
    this.notify();
    return role;
  }

  public async deleteRole(tenantId: string, roleId: string): Promise<void> {
    const all = readFromStorage<Role[]>(KEYS.roles, []);
    const filtered = all.filter((r) => r.id !== roleId || r.tenantId !== tenantId);
    writeToStorage(KEYS.roles, filtered);
    this.notify();
  }

  // ───── Sessions ─────

  public async getSessions(tenantId: string): Promise<UserSession[]> {
    const all = readFromStorage<UserSession[]>(KEYS.sessions, []);
    return all;
  }

  public async saveSession(tenantId: string, session: UserSession): Promise<UserSession> {
    const all = readFromStorage<UserSession[]>(KEYS.sessions, []);
    const idx = all.findIndex((s) => s.id === session.id);
    if (idx >= 0) {
      all[idx] = session;
    } else {
      all.push(session);
    }
    writeToStorage(KEYS.sessions, all);
    this.notify();
    return session;
  }

  // ───── API Keys ─────

  public async getApiKeys(tenantId: string): Promise<ApiKey[]> {
    const all = readFromStorage<ApiKey[]>(KEYS.apikeys, []);
    return all.filter((k) => k.tenantId === tenantId);
  }

  public async saveApiKey(tenantId: string, key: ApiKey): Promise<ApiKey> {
    const all = readFromStorage<ApiKey[]>(KEYS.apikeys, []);
    const idx = all.findIndex((k) => k.id === key.id);
    if (idx >= 0) {
      all[idx] = key;
    } else {
      all.push(key);
    }
    writeToStorage(KEYS.apikeys, all);
    this.notify();
    return key;
  }

  // ───── Audit Logs ─────

  public async getAuditLogs(tenantId: string): Promise<AuditRecord[]> {
    const all = readFromStorage<AuditRecord[]>(KEYS.audit, []);
    return all.filter((r) => r.tenantId === tenantId);
  }

  public async saveAuditLog(tenantId: string, record: AuditRecord): Promise<AuditRecord> {
    const all = readFromStorage<AuditRecord[]>(KEYS.audit, []);
    all.push(record);
    writeToStorage(KEYS.audit, all);
    this.notify();
    return record;
  }

  // ───── Feature Flags ─────

  public async getFeatureFlags(tenantId: string): Promise<FeatureFlag[]> {
    const all = readFromStorage<FeatureFlag[]>("storeready_admin_featureflags_v1", []);
    if (all.length === 0) {
      const defaults: FeatureFlag[] = [
        { key: "ai_chat", enabled: true, description: "Enables AI-driven customer assistant chat portal." },
        { key: "procurement_benchmark", enabled: true, description: "Calculates live benchmarks for suppliers." },
        { key: "voice_console", enabled: true, description: "Floating Hindi/English command voice controls." },
      ];
      writeToStorage("storeready_admin_featureflags_v1", defaults);
      return defaults;
    }
    return all;
  }

  public async saveFeatureFlag(tenantId: string, flag: FeatureFlag): Promise<FeatureFlag> {
    const all = readFromStorage<FeatureFlag[]>("storeready_admin_featureflags_v1", []);
    const idx = all.findIndex((f) => f.key === flag.key);
    if (idx >= 0) {
      all[idx] = flag;
    } else {
      all.push(flag);
    }
    writeToStorage("storeready_admin_featureflags_v1", all);
    this.notify();
    return flag;
  }

  public getBenchmarkSuite(): unknown {
    return null;
  }
}

export const adminRepository = new LocalAdminRepository();
export { KEYS as ADMIN_STORAGE_KEYS };
