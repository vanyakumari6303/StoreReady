// ─────────────────────────────────────────────────────────────
// StoreReady Core — Cache Invalidation Manager
// Orchestrates key namespace evictions across providers
// ─────────────────────────────────────────────────────────────

import { ICacheProvider } from "./cache-provider";

export class CacheInvalidator {
  private provider: ICacheProvider;

  constructor(provider: ICacheProvider) {
    this.provider = provider;
  }

  /**
   * Evicts all keys belonging to a specific namespace
   */
  public async invalidateNamespace(namespace: string): Promise<void> {
    const matchingKeys = await this.provider.keys(namespace);
    await Promise.all(matchingKeys.map((key) => this.provider.delete(key)));
  }
}
