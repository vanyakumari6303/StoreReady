# Extending StoreReady Promotions Engine

This guide details how to extend rules, strategies, and plugins.

---

## 🛠️ 1. Adding a New Eligibility Rule

To add a checkout rule constraint:
1. Implement the `IPromotionRule` interface under `lib/promotions/engine/rule-registry.ts`.
2. Register the rule instance inside the `PromotionRuleRegistry` constructor.

### Example: Wholesaler Minimum Quantity Rule
```typescript
import { IPromotionRule } from "./rule-registry";
import { Promotion, PromotionExecutionContext, ValidationResult, PromotionErrorCode } from "../types";

export class WholesaleQuantityRule implements IPromotionRule {
  public name = "WholesaleQuantityRule";

  public evaluate(promotion: Promotion, context: PromotionExecutionContext): ValidationResult {
    const isWholesale = context.customer.segment === "wholesale";
    if (isWholesale) {
      const totalQty = context.cart.reduce((sum, item) => sum + item.quantity, 0);
      if (totalQty < 10) {
        return {
          valid: false,
          code: PromotionErrorCode.MIN_SUBTOTAL,
          message: "Wholesalers require a minimum quantity of 10 items to trigger discounts."
        };
      }
    }
    return { valid: true };
  }
}
```

---

## 📐 2. Adding a New Discount Strategy

To implement a new pricing algorithm:
1. Implement `IPricingStrategy` under `lib/promotions/engine/registry.ts`.
2. Register it by `PromotionType` inside the `PromotionStrategyRegistry` mapping:

```typescript
export class SpecialRebateStrategy implements IPricingStrategy {
  public calculate(promotion: Promotion, runningTotal: number, items: PromotionCartItem[]): number {
    // Return custom discount math
    return runningTotal > 5000 ? 500 : 0;
  }
}

// In registry.ts constructor:
this.register("special_rebate" as PromotionType, new SpecialRebateStrategy());
```

---

## 📊 3. Registering Analytics Plugins

To compute custom telemetry metrics:
1. Implement `IAnalyticsPlugin` inside `lib/promotions/engine/plugins/index.ts`.
2. Register it in `AnalyticsPluginRegistry`.
