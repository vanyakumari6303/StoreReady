import { Promotion, PromotionCartItem, PromotionType } from "../types";
import { matchesItemScope } from "./rules";

export interface IPricingStrategy {
  calculate(promotion: Promotion, runningTotal: number, items: PromotionCartItem[]): number;
}

export class PercentageStrategy implements IPricingStrategy {
  public calculate(promotion: Promotion, runningTotal: number, items: PromotionCartItem[]): number {
    const scope = promotion.scope;
    if (scope === "order") {
      return (runningTotal * promotion.value) / 100;
    }
    const targetSum = items
      .filter((item) => matchesItemScope(scope, promotion.rules, item))
      .reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    return (targetSum * promotion.value) / 100;
  }
}

export class FlatStrategy implements IPricingStrategy {
  public calculate(promotion: Promotion, runningTotal: number, items: PromotionCartItem[]): number {
    const scope = promotion.scope;
    if (scope === "order") {
      return Math.min(runningTotal, promotion.value);
    }
    const targetSum = items
      .filter((item) => matchesItemScope(scope, promotion.rules, item))
      .reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    return Math.min(targetSum, promotion.value);
  }
}

export class BuyXGetYStrategy implements IPricingStrategy {
  public calculate(promotion: Promotion, runningTotal: number, items: PromotionCartItem[]): number {
    const scope = promotion.scope;
    const targetItems = items.filter((item) => matchesItemScope(scope, promotion.rules, item));
    const totalMatchedQty = targetItems.reduce((sum, item) => sum + item.quantity, 0);

    const minQty = promotion.rules.minQuantity || 2;
    if (totalMatchedQty < minQty) return 0;

    const itemPrices: number[] = [];
    targetItems.forEach((item) => {
      for (let i = 0; i < item.quantity; i++) {
        itemPrices.push(item.unitPrice);
      }
    });

    itemPrices.sort((a, b) => a - b);

    const discountCount = Math.floor(totalMatchedQty / minQty);
    let totalDiscount = 0;
    for (let i = 0; i < discountCount; i++) {
      if (i < itemPrices.length) {
        totalDiscount += (itemPrices[i] * promotion.value) / 100;
      }
    }
    return totalDiscount;
  }
}

export class FreeShippingStrategy implements IPricingStrategy {
  public calculate(promotion: Promotion, runningTotal: number, items: PromotionCartItem[]): number {
    // Return standard shipping discount offset flat value of ₹100
    return 100;
  }
}

export class CashbackStrategy implements IPricingStrategy {
  public calculate(promotion: Promotion, runningTotal: number, items: PromotionCartItem[]): number {
    // Cashback does not reduce subtotal immediately, it returns wallet rewards
    return 0;
  }
}

export class LoyaltyStrategy implements IPricingStrategy {
  public calculate(promotion: Promotion, runningTotal: number, items: PromotionCartItem[]): number {
    // Loyalty boosts points only
    return 0;
  }
}

export class WalletStrategy implements IPricingStrategy {
  public calculate(promotion: Promotion, runningTotal: number, items: PromotionCartItem[]): number {
    // Wallet deduction is processed separately after discounts
    return 0;
  }
}

class PromotionStrategyRegistry {
  private strategies = new Map<PromotionType, IPricingStrategy>();

  constructor() {
    this.register("percentage", new PercentageStrategy());
    this.register("flat", new FlatStrategy());
    this.register("buy_x_get_y", new BuyXGetYStrategy());
    this.register("free_shipping", new FreeShippingStrategy());
    this.register("cashback", new CashbackStrategy());
    this.register("loyalty_bonus", new LoyaltyStrategy());
    this.register("store_credit", new WalletStrategy());
  }

  public register(type: PromotionType, strategy: IPricingStrategy) {
    this.strategies.set(type, strategy);
  }

  public get(type: PromotionType): IPricingStrategy {
    const strategy = this.strategies.get(type);
    if (!strategy) {
      throw new Error(`Pricing strategy for promotion type "${type}" is not registered.`);
    }
    return strategy;
  }
}

export const registry = new PromotionStrategyRegistry();
export { PromotionStrategyRegistry };
