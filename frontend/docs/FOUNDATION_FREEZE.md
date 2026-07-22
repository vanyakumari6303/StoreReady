# StoreReady v1.0 Foundation Freeze

This document freezes the baseline codebase before starting Milestone 10 (Procurement).

---

## 🔒 Frozen Modules

- **Authentication**: Fully isolated JWT authentication wrapper.
- **Dashboard & KPIs**: Core metrics widgets and layout structures.
- **Customer CRM**: Tenant-aware customer profile lists.
- **Inventory Control**: Barcode tracking, stock listings, category images mappings.
- **Orders Management**: Order placement workflow, statuses update modals.
- **Promotions Engine**: Unified class-based calculations pipeline.

---

## ⚙️ Frozen Rules

1. **No Breaking API Changes**: Core signatures (`calculateFinalInvoice`, `simulateInvoice`) must remain backwards compatible.
2. **No Storage schema Modifications**: Do not alter `storeready_*_v1` formats without providing explicit upgrade scripts.
3. **Additive Refactoring only**: Additional features for subsequent milestones must hook into adapters or registries.
4. **Adapter Integration Only**: POS, Orders, and Procurement must map their data through adapters.
