# Procurement Engine — Architecture Reference

## Component Architecture

```
                ┌────────────────────────────────┐
                │     ProcurementEngine Class    │
                │    (Single Source of Truth)     │
                └───────────────┬────────────────┘
                                │
        ┌───────────────────────┼───────────────────────┐
        ▼                       ▼                       ▼
┌──────────────┐      ┌──────────────────┐     ┌──────────────┐
│   Validators │      │   Calculator     │     │   Matching   │
│  (Pure)      │      │  (Pure)          │     │   Engine     │
└──────────────┘      └──────────────────┘     └──────────────┘
        │                       │                       │
        ▼                       ▼                       ▼
┌──────────────┐      ┌──────────────────┐     ┌──────────────┐
│   Approval   │      │   Analytics      │     │   Events     │
│   Engine     │      │   Engine         │     │   Bus        │
└──────────────┘      └──────────────────┘     └──────────────┘
```

## Immutable Processing Pipeline

1. Validate Tenant
2. Validate Supplier
3. Validate Purchase Order
4. Validate Approval Rules
5. Calculate Purchase Totals
6. Apply Supplier Rebates (via Promotion Adapter)
7. Generate Purchase Totals
8. Create Goods Receipt
9. Update Inventory (via Inventory Adapter only)
10. Three-Way Matching (PO ↔ GRN ↔ Invoice)
11. Generate Ledger Entries
12. Generate Audit Events
13. Return Immutable Result

## Module Boundaries

- **Procurement owns**: PO lifecycle, supplier validation, GRN processing, three-way matching, approval workflow, procurement analytics
- **Procurement consumes**: PromotionEngine (via promotion-adapter.ts), Inventory API (via inventory-adapter.ts)
- **Procurement never touches**: lib/promotions/ internals, direct localStorage, inventory stock directly

## Adapter Architecture

```
┌─────────────────┐     ┌────────────────────┐     ┌──────────────────┐
│ inventory-       │     │ promotion-          │     │ supplier-         │
│ adapter.ts       │     │ adapter.ts          │     │ adapter.ts        │
│                  │     │                     │     │                   │
│ Maps GRN →       │     │ Maps PO/Supplier →  │     │ Maps API →        │
│ Stock Updates    │     │ PromotionContext    │     │ EnterpriseSupplier│
└─────────────────┘     └────────────────────┘     └──────────────────┘
```
