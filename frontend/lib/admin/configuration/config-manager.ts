// ─────────────────────────────────────────────────────────────
// StoreReady Admin — Configuration Management System
// Supports System → Tenant → Store → User precedence resolution
// ─────────────────────────────────────────────────────────────

import { readFromStorage, writeToStorage } from "../storage";
import { sha256 } from "../../security/jwt";

const CONFIG_KEY = "storeready_admin_config_v1";
const CONFIG_HISTORY_KEY = "storeready_admin_config_history_v1";

export type ConfigScope = "system" | "tenant" | "store" | "user";

export interface ConfigEntry {
  key: string;
  value: unknown;
  scope: ConfigScope;
  scopeId: string;         // tenantId | storeId | userId | "system"
  description?: string;
  updatedAt: string;
  updatedBy: string;
  version: number;
  hash: string;            // SHA-256 of key+value for tamper detection
}

export interface ConfigHistoryEntry extends ConfigEntry {
  historyId: string;
  changedAt: string;
  previousValue: unknown;
  rollbackTarget: boolean;
}

export interface IConfigManager {
  set(key: string, value: unknown, scope: ConfigScope, scopeId: string, updatedBy: string, description?: string): Promise<ConfigEntry>;
  get<T = unknown>(key: string, scopeId: string, defaultValue?: T): Promise<T>;
  resolve<T = unknown>(key: string, context: { tenantId: string; storeId?: string; userId?: string }, defaultValue?: T): Promise<T>;
  rollback(key: string, scope: ConfigScope, scopeId: string, historyId: string): Promise<ConfigEntry | null>;
  getHistory(key: string, scope: ConfigScope, scopeId: string): Promise<ConfigHistoryEntry[]>;
}

export class ConfigManager implements IConfigManager {
  private getEntries(): ConfigEntry[] {
    return readFromStorage<ConfigEntry[]>(CONFIG_KEY, []);
  }

  private loadHistory(): ConfigHistoryEntry[] {
    return readFromStorage<ConfigHistoryEntry[]>(CONFIG_HISTORY_KEY, []);
  }

  private saveEntries(entries: ConfigEntry[]): void {
    writeToStorage(CONFIG_KEY, entries);
  }

  private saveHistory(history: ConfigHistoryEntry[]): void {
    writeToStorage(CONFIG_HISTORY_KEY, history);
  }

  public async set(
    key: string,
    value: unknown,
    scope: ConfigScope,
    scopeId: string,
    updatedBy: string,
    description?: string
  ): Promise<ConfigEntry> {
    const entries = this.getEntries();
    const existingIdx = entries.findIndex((e) => e.key === key && e.scope === scope && e.scopeId === scopeId);

    const version = existingIdx !== -1 ? entries[existingIdx].version + 1 : 1;
    const hash = sha256(`${key}::${JSON.stringify(value)}::${scope}::${scopeId}`);

    const entry: ConfigEntry = {
      key, value, scope, scopeId, description,
      updatedAt: new Date().toISOString(),
      updatedBy,
      version,
      hash,
    };

    // Archive existing value to loadHistory before overwriting
    if (existingIdx !== -1) {
      const prev = entries[existingIdx];
      const history = this.loadHistory();
      history.push({
        ...prev,
        historyId: `hist_${Date.now()}`,
        changedAt: new Date().toISOString(),
        previousValue: prev.value,
        rollbackTarget: true,
      });
      this.saveHistory(history);
      entries[existingIdx] = entry;
    } else {
      entries.push(entry);
    }

    this.saveEntries(entries);
    return entry;
  }

  public async get<T = unknown>(key: string, scopeId: string, defaultValue?: T): Promise<T> {
    const entries = this.getEntries();
    const match = entries.find((e) => e.key === key && e.scopeId === scopeId);
    return (match?.value as T) ?? (defaultValue as T);
  }

  /**
   * Resolves configuration with full precedence: System → Tenant → Store → User
   * The most specific scope wins.
   */
  public async resolve<T = unknown>(
    key: string,
    context: { tenantId: string; storeId?: string; userId?: string },
    defaultValue?: T
  ): Promise<T> {
    const entries = this.getEntries();
    const findVal = (scope: ConfigScope, scopeId: string): T | undefined => {
      const e = entries.find((en) => en.key === key && en.scope === scope && en.scopeId === scopeId);
      return e?.value as T | undefined;
    };

    // Highest precedence wins
    if (context.userId) {
      const v = findVal("user", context.userId);
      if (v !== undefined) return v;
    }
    if (context.storeId) {
      const v = findVal("store", context.storeId);
      if (v !== undefined) return v;
    }
    {
      const v = findVal("tenant", context.tenantId);
      if (v !== undefined) return v;
    }
    {
      const v = findVal("system", "system");
      if (v !== undefined) return v;
    }

    return defaultValue as T;
  }

  public async rollback(key: string, scope: ConfigScope, scopeId: string, historyId: string): Promise<ConfigEntry | null> {
    const history = this.loadHistory();
    const target = history.find((h) => h.historyId === historyId && h.key === key && h.scope === scope && h.scopeId === scopeId);
    if (!target) return null;

    // Restore to that historical version
    return this.set(key, target.value, scope, scopeId, "system-rollback");
  }

  public async getHistory(key: string, scope: ConfigScope, scopeId: string): Promise<ConfigHistoryEntry[]> {
    return this.loadHistory().filter(
      (h) => h.key === key && h.scope === scope && h.scopeId === scopeId
    );
  }
}

export const defaultConfigManager = new ConfigManager();
