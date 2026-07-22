// ─────────────────────────────────────────────────────────────
// StoreReady Core — Configuration Provider
// Supports typed lookups, mutable/readonly constraints, and simulated encryption
// ─────────────────────────────────────────────────────────────

import { DomainException } from "../result/exceptions";

export type ConfigValueType = "mutable" | "readonly" | "encrypted";

export interface ConfigEntry<T = unknown> {
  key: string;
  value: T;
  type: ConfigValueType;
  description?: string;
  version: number;
}

export interface IConfigProvider {
  get<T = unknown>(key: string, defaultValue?: T): T;
  set<T = unknown>(key: string, value: T, type?: ConfigValueType, description?: string): void;
  has(key: string): boolean;
  keys(): string[];
  entries(): Omit<ConfigEntry, "value">[]; // Secure listings (hides encrypted values)
}

export class ConfigProvider implements IConfigProvider {
  private values = new Map<string, ConfigEntry>();
  private encryptionKey = "storeready_vault_secret";

  /** Simple simulated XOR encryption/decryption for config values */
  private encrypt(value: string): string {
    let result = "";
    for (let i = 0; i < value.length; i++) {
      const charCode = value.charCodeAt(i) ^ this.encryptionKey.charCodeAt(i % this.encryptionKey.length);
      result += String.fromCharCode(charCode);
    }
    return btoa(result);
  }

  private decrypt(valueStr: string): string {
    try {
      const raw = atob(valueStr);
      let result = "";
      for (let i = 0; i < raw.length; i++) {
        const charCode = raw.charCodeAt(i) ^ this.encryptionKey.charCodeAt(i % this.encryptionKey.length);
        result += String.fromCharCode(charCode);
      }
      return result;
    } catch {
      return valueStr;
    }
  }

  public get<T = unknown>(key: string, defaultValue?: T): T {
    const entry = this.values.get(key);
    if (!entry) {
      if (defaultValue !== undefined) return defaultValue;
      throw new DomainException("CFG-701", `Configuration key '${key}' not found.`);
    }

    if (entry.type === "encrypted") {
      const decrypted = this.decrypt(entry.value as string);
      try {
        return JSON.parse(decrypted) as T;
      } catch {
        return decrypted as unknown as T;
      }
    }

    return entry.value as T;
  }

  public set<T = unknown>(key: string, value: T, type: ConfigValueType = "mutable", description?: string): void {
    const existing = this.values.get(key);
    if (existing && existing.type === "readonly") {
      throw new DomainException("CFG-702", `Configuration key '${key}' is read-only and cannot be overridden.`);
    }

    let storedValue: unknown = value;
    if (type === "encrypted") {
      const serialized = typeof value === "string" ? value : JSON.stringify(value);
      storedValue = this.encrypt(serialized);
    }

    const version = existing ? existing.version + 1 : 1;
    this.values.set(key, {
      key,
      value: storedValue,
      type,
      description,
      version
    });
  }

  public has(key: string): boolean {
    return this.values.has(key);
  }

  public keys(): string[] {
    return Array.from(this.values.keys());
  }

  /**
   * Returns metadata about the configuration keys.
   * Ensures that the actual encrypted payload is never exposed to lists.
   */
  public entries(): Omit<ConfigEntry, "value">[] {
    return Array.from(this.values.values()).map(({ value, ...meta }) => meta);
  }
}
