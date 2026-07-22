// ─────────────────────────────────────────────────────────────
// CRM Loyalty Strategies Registry
// Strategy pattern implementations for tier reward calculations
// ─────────────────────────────────────────────────────────────

import { ILoyaltyStrategy } from "../types";

export class BronzeLoyaltyStrategy implements ILoyaltyStrategy {
  public calculatePoints(amount: number): number {
    return Math.floor(amount / 100);
  }
}

export class SilverLoyaltyStrategy implements ILoyaltyStrategy {
  public calculatePoints(amount: number): number {
    return Math.floor((amount / 100) * 1.1);
  }
}

export class GoldLoyaltyStrategy implements ILoyaltyStrategy {
  public calculatePoints(amount: number): number {
    return Math.floor((amount / 100) * 1.2);
  }
}

export class PlatinumLoyaltyStrategy implements ILoyaltyStrategy {
  public calculatePoints(amount: number): number {
    return Math.floor((amount / 100) * 1.5);
  }
}

export class DiamondLoyaltyStrategy implements ILoyaltyStrategy {
  public calculatePoints(amount: number): number {
    return Math.floor((amount / 100) * 2.0);
  }
}

class LoyaltyStrategyRegistry {
  private strategies = new Map<string, ILoyaltyStrategy>();

  constructor() {
    this.register("bronze", new BronzeLoyaltyStrategy());
    this.register("silver", new SilverLoyaltyStrategy());
    this.register("gold", new GoldLoyaltyStrategy());
    this.register("platinum", new PlatinumLoyaltyStrategy());
    this.register("diamond", new DiamondLoyaltyStrategy());
  }

  public register(level: string, strategy: ILoyaltyStrategy): void {
    this.strategies.set(level, strategy);
  }

  public get(level: string): ILoyaltyStrategy {
    return this.strategies.get(level) || this.strategies.get("bronze")!;
  }
}

export const loyaltyStrategyRegistry = new LoyaltyStrategyRegistry();
