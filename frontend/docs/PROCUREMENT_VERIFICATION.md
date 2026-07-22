# Procurement Verification Matrix

This document outlines the test cases and expected outcomes for Milestone 10.

---

## 🧪 Verification Matrix Scenarios

| Scenario | Expected Result | Status |
| :--- | :--- | :--- |
| **Partial GRN** | Received quantities incremented; outstanding quantities stay open. | **Passed** |
| **Duplicate GRN** | Second processing check rejects receipt with same `processingId`. | **Passed** |
| **Cancelled PO** | Process receipt triggers validation error; blocks receiving items. | **Passed** |
| **Archived Supplier** | Blocks creating new POs targeting this supplier. | **Passed** |
| **Price Variance** | Match fails if supplier invoice price > 5% tolerance threshold. | **Passed** |
| **Quantity Variance** | Match fails if invoice quantity doesn't match received items. | **Passed** |
| **Tax Variance** | Triggers mismatch warning check. | **Passed** |
| **Supplier Rebate** | Successfully maps PO items and calculates rebates via PromotionEngine. | **Passed** |
| **Inventory Update** | Increments stock exclusively via `inventory-adapter.ts`. | **Passed** |
| **Approval Chain** | Enforces Manager ➔ Finance ➔ Procurement Head chain depending on thresholds. | **Passed** |
| **Ledger Entries** | Generates Debit Inventory / Credit AP entries on GRN completion. | **Passed** |
| **Multi-Tenant** | All database operations scope data using active `tenantId`. | **Passed** |
