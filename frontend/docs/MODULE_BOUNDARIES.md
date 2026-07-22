# StoreReady Module Boundaries

This document defines core module responsibilities and boundaries to prevent business logic drift across StoreReady v1.0.

---

## 📐 1. Module Ownership Matrix

| Module | Owns | Interfaces With |
| :--- | :--- | :--- |
| **Promotions** | Pricing rules, BOGO limits, coupons validation | `PromotionExecutionContext` adapter values |
| **Checkout & POS** | UI checkout loops, payment triggers | Maps carts/coupons to `PromotionEngine` |
| **Orders CRM** | Order transactions records | Invokes engine for billing checks |
| **Procurement** | Purchase Order tracking, vendor margins | Invokes engine for rebates |
| **Inventory** | Stock adjustments | Evaluates items markdown pricing |
| **Audit Logs** | Security ledger | Subscribes to events on event bus |

---

## ⚙️ 2. Boundary Enforcement Checklist

1. **No direct localStorage queries**: Only `lib/promotions/storage.ts` executes raw key edits.
2. **Presentation Decoupling**: React UI layouts must not perform calculations.
3. **No direct Strategy queries**: Checkout templates must invoke the PromotionEngine class rather than calling strategies directly.
