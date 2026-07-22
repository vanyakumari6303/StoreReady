// ─────────────────────────────────────────────────────────────
// StoreReady Core — DI inject() helper
// Shorthand for resolving services from the default container
// ─────────────────────────────────────────────────────────────

import { defaultContainer } from "./container";

/**
 * Resolves a service from the global default container by Symbol token.
 *
 * Usage:
 *   const logger = inject<ILogger>(TOKENS.Logger);
 *   const repo   = inject<ICrmRepository>(TOKENS.CrmRepository);
 */
export function inject<T>(token: symbol): T {
  return defaultContainer.resolve<T>(token);
}

export { defaultContainer };
