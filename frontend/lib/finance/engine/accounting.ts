// ─────────────────────────────────────────────────────────────
// Finance Accounting Helper
// Math calculations for balance aggregations
// ─────────────────────────────────────────────────────────────

import { Account } from "../types";

/**
 * Totals all assets balances.
 */
export function totalAssets(accounts: Account[]): number {
  return accounts
    .filter((a) => a.category === "asset")
    .reduce((sum, a) => sum + a.balance, 0);
}

/**
 * Totals all liabilities balances.
 */
export function totalLiabilities(accounts: Account[]): number {
  return accounts
    .filter((a) => a.category === "liability")
    .reduce((sum, a) => sum + a.balance, 0);
}

/**
 * Totals all equity balances.
 */
export function totalEquity(accounts: Account[]): number {
  return accounts
    .filter((a) => a.category === "equity")
    .reduce((sum, a) => sum + a.balance, 0);
}
