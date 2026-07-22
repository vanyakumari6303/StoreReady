# StoreReady Promotions & Discount Engine Documentation

This document describes the design system, data model, calculation pipeline, and architectural decisions of the client-side enterprise Promotions & Discount Engine inside StoreReady.

---

## 🏛️ Architecture Overview

The Promotions Engine operates strictly under the modular coding conventions of the StoreReady platform:

```
                  ┌──────────────────────────────┐
                  │      React UI Layout         │
                  └──────────────┬───────────────┘
                                 │
                                 ▼
                  ┌──────────────────────────────┐
                  │       PromotionEngine        │
                  │   ( calculateFinalInvoice )  │
                  └──────────────┬───────────────┘
                                 │
                    ┌────────────┼────────────┐
                    ▼            ▼            ▼
               ┌──────────┐ ┌──────────┐ ┌──────────┐
               │Scheduler │ │Rules     │ │Validators│
               └──────────┘ └──────────┘ └──────────┘
```

1. **Business Logic Isolation**: React components never compute prices, taxes, or discounts. They call `calculateFinalInvoice` and render the traces returned.
2. **Strategy Pattern Pricing**: Individual strategies (Percentage, Flat, BOGO, Cashback, Shipping) are registered inside `PromotionStrategyRegistry` and executed dynamically.
3. **Repository Abstraction**: UI components access data via `IPromotionRepository` which isolates storage operations.

---

## 🚀 15-Step Pricing Execution Pipeline

Every checkout calculation pipeline executes in this exact sequence:

1. **Validate Customer**: Checks if customer ID and parameters exist.
2. **Validate Cart**: Exits early if empty cart list is evaluated.
3. **Load active promotions**: Reads running campaigns for the current active tenant.
4. **Evaluate schedules**: Verifies dates boundaries and dynamic happy hours.
5. **Evaluate eligibility**: Runs loyalty tiers, segments, and first-time orders constraints checks.
6. **Remove invalid promotions**: Filters out mismatched rules.
7. **Sort by priority**: Arranges campaigns by priority rank (ASC).
8. **Resolve stacking conflicts**: Enforces compatibility (disallows multiple coupons).
9. **Apply discounts**: Calculates pricing reductions on subtotal using strategies.
10. **Apply wallet/store credit**: Deducts user balances.
11. **Calculate GST**: Computes tax at `gstRate` parameters (standard 18%).
12. **Calculate cashback**: Calculates wallet cashback rewards.
13. **Calculate loyalty points**: Awards points based on `rewardPointRatio`.
14. **Generate execution trace**: Formats step-by-step receipt steps log.
15. **Return immutable result**: Outputs final invoice metrics list.

---

## 📊 Priority Conflict Resolution

When multiple promotions are valid, the engine solves collisions deterministically:
1. **Primary**: Sorts by `priority ASC` (Lower number evaluates first).
2. **Secondary**: Tie-breaker by campaign category:
   `FLASH` ➔ `CLEARANCE` ➔ `SEASONAL` ➔ `COUPON` ➔ `CASHBACK` ➔ `LOYALTY` ➔ `WELCOME` ➔ `BIRTHDAY` ➔ `MANUAL` ➔ `AUTOMATED`
3. **Tertiary**: Earliest creation date (`createdAt` ASC) wins.

---

## 💾 Storage Version Registry

Every stored object inside `localStorage` is enveloped under a version tag:
```json
{
  "version": 1,
  "createdAt": "2026-07-01T12:00:00.000Z",
  "updatedAt": "2026-07-01T12:00:00.000Z",
  "data": [...]
}
```
All low-level parse operations evaluate and upgrade schema models automatically via `migrateStorage()`.

---

## ⚙️ Lifecycle State Machine Transitions

Allowed states for any campaign:
- `draft` ➔ `scheduled` | `running` | `archived`
- `scheduled` ➔ `running` | `paused` | `expired`
- `running` ➔ `paused` | `expired`
- `paused` ➔ `running` | `expired`
- `expired` ➔ `archived`

*Note: Delete triggers archive state to comply with transactional history audits.*
