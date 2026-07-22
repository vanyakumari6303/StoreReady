# POS checkout Terminal — Architecture Design

This document details the system design, registries, and isolation rules for the POS checkout terminal.

---

## 🏛️ Component Relationship Diagram

```
                 ┌────────────────────────────────┐
                 │          PosEngine             │
                 │   (15-step checkout pipeline)  │
                 └───────────────┬────────────────┘
                                 │
     ┌───────────────────────────┼───────────────────────────┐
     ▼                           ▼                           ▼
┌──────────────┐       ┌──────────────────┐        ┌──────────────┐
│  TaxProvider │       │ PaymentStrategy  │        │ Receipt &    │
│  Registry    │       │ Registry         │        │ Invoice Reg. │
└──────────────┘       └──────────────────┘        └──────────────┘
     │                           │                           │
     ▼                           ▼                           ▼
┌──────────────┐       ┌──────────────────┐        ┌──────────────┐
│ GST Tax      │       │ Cash, Card, UPI, │        │ Thermal,     │
│ Calculator   │       │ Wallet Strategies│        │ Compact      │
└──────────────┘       └──────────────────┘        └──────────────┘
```

---

## 🔒 Module Boundaries & Adapters

- **lib/pos/ types & engines**: Independent from Next.js page layers or React components.
- **inventory-adapter.ts**: Stock deductions occur strictly via this adapter; supports Reserved ➔ Committed ➔ Released reservation lifecycles.
- **promotion-adapter.ts**: Translates cart items contexts to map supplier rebates evaluations via the frozen promotions engine calculateFinalInvoice API.
