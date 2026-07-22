# Finance & Accounting Subsystem — Architecture Design

This document details the system design, registries, and isolation rules for the Finance, Accounting & General Ledger module.

---

## 🏛️ Component Relationship Diagram

```
                 ┌────────────────────────────────┐
                 │         FinanceEngine          │
                 │   (double-entry transactions)  │
                 └───────────────┬────────────────┘
                                 │
     ┌───────────────────────────┼───────────────────────────┐
     ▼                           ▼                           ▼
┌──────────────┐       ┌──────────────────┐        ┌──────────────┐
│  Analytics   │       │ Report           │        │ Journal &    │
│  Ratios      │       │ Generators       │        │ Ledger Mgr   │
└──────────────┘       └──────────────────┘        └──────────────┘
     │                           │                           │
     ▼                           ▼                           ▼
┌──────────────┐       ┌──────────────────┐        ┌──────────────┐
│ Working Cap. │       │ Trial Balance,   │        │ Drafts,      │
│ Plugins      │       │ P&L, Bal Sheet   │        │ Postings Dr/Cr│
└──────────────┘       └──────────────────┘        └──────────────┘
```

---

## 🔒 Module Boundaries & Adapters

- **lib/finance/ types & engines**: Independent from Next.js page layers or React components.
- **sales-adapter.ts**: Translates billing sales orders to GL debit/credit entries.
- **pos-adapter.ts**: Translates terminal cash receipts to GL debit/credit entries.
- **procurement-adapter.ts**: Translates supplier GRNs to GL debit/credit entries.
- **inventory-adapter.ts**: Translates shrinkage loss values to GL debit/credit entries.
- **crm-adapter.ts**: Translates customer loyalty liabilities to GL debit/credit entries.
- **promotions-adapter.ts**: Translates discount promotions to GL debit/credit entries.
