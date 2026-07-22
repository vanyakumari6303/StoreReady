// ─────────────────────────────────────────────────────────────
// StoreReady Core — Config Registry
// Coordinates namespaced config providers per module
// ─────────────────────────────────────────────────────────────

import { ConfigProvider, IConfigProvider } from "./config-provider";

export interface IConfigRegistry {
  getProvider(namespace: string): IConfigProvider;
  registerProvider(namespace: string, provider: IConfigProvider): void;
}

export class ConfigRegistry implements IConfigRegistry {
  private registries = new Map<string, IConfigProvider>();

  constructor() {
    // Automatically pre-initialize namespaced registries
    this.registries.set("system", new ConfigProvider());
    this.registries.set("auth", new ConfigProvider());
    this.registries.set("crm", new ConfigProvider());
    this.registries.set("finance", new ConfigProvider());
    this.registries.set("pos", new ConfigProvider());
    this.registries.set("inventory", new ConfigProvider());
    this.registries.set("reporting", new ConfigProvider());
    this.registries.set("procurement", new ConfigProvider());
    this.registries.set("promotions", new ConfigProvider());
  }

  public getProvider(namespace: string): IConfigProvider {
    let provider = this.registries.get(namespace);
    if (!provider) {
      provider = new ConfigProvider();
      this.registries.set(namespace, provider);
    }
    return provider;
  }

  public registerProvider(namespace: string, provider: IConfigProvider): void {
    this.registries.set(namespace, provider);
  }
}

export const defaultConfigRegistry = new ConfigRegistry();
