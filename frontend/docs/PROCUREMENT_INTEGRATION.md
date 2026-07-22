# Procurement Integration Guide

This document describes how the Procurement Engine integrates with outer systems.

---

## 📦 1. Inventory Updates (GRN Integration)

When a GRN reaches `completed` or `partial` state, stock counts must increase automatically.
- **Rule**: Stock is adjusted exclusively via `lib/procurement/adapters/inventory-adapter.ts`.
- **Flow**:
  1. Operator submits GRN via `GoodsReceiptsPage`.
  2. The page calls `engine.processGoodsReceipt()`.
  3. On success, the return contains an array of updates: `inventoryUpdates: { productId, quantityAdded }[]`.
  4. The page calls `applyInventoryUpdates()` from the inventory adapter to safely modify the product stock.

---

## 💎 2. Supplier Rebates (Promotions Integration)

Rebates use the existing **Milestone 9 Promotions Engine** without modifying it.
- **Rule**: Map the supplier to a `PromotionCustomer` and the PO line items to `PromotionCartItem[]` via `lib/procurement/adapters/promotion-adapter.ts`.
- **Flow**:
  1. `mapPOToPromotionContext(po, supplier)` returns `PromotionExecutionContext`.
  2. `PromotionEngine.calculateFinalInvoice()` evaluates target rebates.
  3. `extractRebateAmount()` maps the calculated discount back as `rebateAmount` for the purchase order.
