# StoreReady Promotions Integration Guide

This guide details how other modules (POS Checkout, CRM, Inventory, Procurement) consume the unified pricing engine.

---

## 🛒 1. Checkout / POS Terminal Integration

The POS terminal or standard web checkout collects cart items, active coupon input, and queries `calculateFinalInvoice` dynamically:

```typescript
import { createPromotionEngine } from "@/lib/promotions/promotion-engine";

const engine = createPromotionEngine();

const checkoutCart = [
  { productId: "prod_milk_01", quantity: 3, unitPrice: 60, categoryId: "Grocery" }
];

const customerInfo = {
  id: "cust_VIP_001",
  tenantId: "tenant_demo",
  loyaltyTier: "gold",
  walletBalance: 200
};

const result = await engine.calculateFinalInvoice({
  customer: customerInfo,
  cart: checkoutCart,
  coupon: "FESTIVAL15",
  useWallet: true,
  tenantId: "tenant_demo",
  date: new Date().toISOString(),
  isSimulation: false // commit redemption tally on database
});

console.log("Payable:", result.finalTotal);
console.log("Discount Applied:", result.discount);
```

---

## 📦 2. Procurement (Milestone 10)

Purchase orders or vendor shipments should leverage the engine config or strategy values to compute procurement margins and GST tax balances:

```typescript
import { PromotionEngineConfig } from "@/lib/promotions/engine/config";

// Use standard configurations to align inventory taxes
const gstRate = PromotionEngineConfig.gstRate;
```

---

## 🔔 3. Notifications & Lifecycle Scheduler

The notification daemon checks expiring campaigns list dynamically to trigger alerts:

```typescript
const stats = await engine.calculateAnalytics("30d", tenantId);

stats.expiringCampaigns.forEach((camp) => {
  console.log(`Alert: Promotion "${camp.name}" ends in ${camp.daysLeft} days.`);
});
```
---

## ⚙️ 4. API Backend Migration Path

When transitioning from client-side localStorage to FastAPI backend:
1. Implement `FastApiPromotionRepository` conforming to `IPromotionRepository`.
2. Swap the DI instantiation:
   ```typescript
   const backendEngine = createPromotionEngine({
     repository: new FastApiPromotionRepository()
   });
   ```
   No UI page or layout code needs to change!
