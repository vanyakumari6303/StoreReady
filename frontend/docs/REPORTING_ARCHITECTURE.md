# Reporting & Business Intelligence — Architecture Design

This document details the system design, registries, and isolation rules for the Reporting & BI dashboards.

---

## 🏛️ Component Relationship Diagram

```
                 ┌────────────────────────────────┐
                 │        ReportingEngine         │
                 │   (dashboard KPI aggregations) │
                 └───────────────┬────────────────┘
                                 │
     ┌───────────────────────────┼───────────────────────────┐
     ▼                           ▼                           ▼
┌──────────────┐       ┌──────────────────┐        ┌──────────────┐
│  Forecasting │       │ Exporters        │        │ Cache        │
│  Model       │       │ Registry         │        │ Snapshots    │
└──────────────┘       └──────────────────┘        └──────────────┘
     │                           │                           │
     ▼                           ▼                           ▼
┌──────────────┐       ┌──────────────────┐        ┌──────────────┐
│ Moving Avg   │       │ CSV / Excel      │        │ Envelope     │
│ Projections  │       │ Plain-text data  │        │ Validation   │
└──────────────┘       └──────────────────┘        └──────────────┘
```

---

## 🔒 Module Boundaries & Adapters

- **lib/reporting/ types & engines**: Independent from Next.js page layers or React components.
- **sales-adapter.ts**: Translates completed sales orders count to sales KPI targets.
- **inventory-adapter.ts**: Translates product list to calculate dead stock and turnover.
- **procurement-adapter.ts**: Translates GRN totals to lead times and vendor indices.
- **finance-adapter.ts**: Translates GL Chart accounts to liquidity working capital ratios.
- **crm-adapter.ts**: Translates loyalty points and wallet balances.
- **pos-adapter.ts**: Translates cashier sales shifts histories.
- **promotions-adapter.ts**: Translates applied discounts.
