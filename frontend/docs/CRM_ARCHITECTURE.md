# CRM & Loyalty Platform — Architecture Design

This document details the system design, registries, and isolation rules for the Customer CRM & Loyalty Platform.

---

## 🏛️ Component Relationship Diagram

```
                 ┌────────────────────────────────┐
                 │           CrmEngine            │
                 │   (CRM process activity run)   │
                 └───────────────┬────────────────┘
                                 │
     ┌───────────────────────────┼───────────────────────────┐
     ▼                           ▼                           ▼
┌──────────────┐       ┌──────────────────┐        ┌──────────────┐
│  Loyalty     │       │  Wallet          │        │ Recommender  │
│  Registry    │       │  Registry        │        │ Engine       │
└──────────────┘       └──────────────────┘        └──────────────┘
     │                           │                           │
     ▼                           ▼                           ▼
┌──────────────┐       ┌──────────────────┐        ┌──────────────┐
│ Bronze/Gold  │       │ Credit/Debit     │        │ Cross-sell   │
│ Strategies   │       │ Strategies       │        │ Suggests     │
└──────────────┘       └──────────────────┘        └──────────────┘
```

---

## 🔒 Module Boundaries & Adapters

- **lib/crm/ types & engines**: Independent from Next.js page layers or React components.
- **pos-adapter.ts**: Translates completed cashier checkouts receipts to points and wallet values.
- **promotions-adapter.ts**: Exports target segment tags for Coupon/Discount campaigns validation rules.
- **analytics-adapter.ts**: Integrates customer purchase logs to calculate average basket value metrics.
