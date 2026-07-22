// ─────────────────────────────────────────────────────────────
// CRM Wallet Strategies Registry
// Implements Strategy pattern for wallet credit/debit adjustments
// ─────────────────────────────────────────────────────────────

import { IWalletStrategy } from "../types";

export class CreditWalletStrategy implements IWalletStrategy {
  public applyTransaction(balance: number, amount: number): number {
    return balance + amount;
  }
}

export class DebitWalletStrategy implements IWalletStrategy {
  public applyTransaction(balance: number, amount: number): number {
    return Math.max(0, balance - amount);
  }
}

class WalletStrategyRegistry {
  private strategies = new Map<string, IWalletStrategy>();

  constructor() {
    this.register("credit", new CreditWalletStrategy());
    this.register("debit", new DebitWalletStrategy());
    this.register("refund", new CreditWalletStrategy());
    this.register("cashback", new CreditWalletStrategy());
  }

  public register(type: string, strategy: IWalletStrategy): void {
    this.strategies.set(type, strategy);
  }

  public get(type: string): IWalletStrategy {
    return this.strategies.get(type) || this.strategies.get("credit")!;
  }
}

export const walletStrategyRegistry = new WalletStrategyRegistry();
export { WalletStrategyRegistry };
