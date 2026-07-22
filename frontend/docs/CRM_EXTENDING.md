# Extending CRM & Loyalty Modules

This document details how to extend the customer CRM strategies and segmentation tags.

---

## 🏆 1. Adding a New Loyalty Tier Strategy

1. Create a class implementing the `ILoyaltyStrategy` interface:
   ```typescript
   export class ExecutiveLoyaltyStrategy implements ILoyaltyStrategy {
     public calculatePoints(amount: number): number {
       return Math.floor((amount / 100) * 3.0); // 3x points multiplier
     }
   }
   ```
2. Register the strategy class within `loyaltyStrategyRegistry` inside `lib/crm/engine/loyalty.ts`:
   ```typescript
   this.register("executive", new ExecutiveLoyaltyStrategy());
   ```

---

## 🏷️ 2. Adding a New RFM Segmentation Tag Rule

1. Update the tags evaluation list in `classifyCustomerTags` inside `lib/crm/engine/segmentation.ts`:
   ```typescript
   if (clv.totalOrders > 20) {
     tags.push("Super Shopper");
   }
   ```
