# Procurement Engine Specs

The `ProcurementEngine` class coordinates all supplier procurement transactions.

---

## 🏛️ Main APIs

- **`createPurchaseOrder(tenantId, po)`**: Validates input data, sets sequential PO number, evaluates totals, and persists new draft PO.
- **`submitForApproval(tenantId, poId)`**: Transitions PO from `draft` to `pending_approval`.
- **`approvePurchaseOrder(tenantId, poId, approverRole, approverName, comment)`**: Records an approval stamp in the history and updates the PO status to `approved` if all roles complete approval.
- **`processGoodsReceipt(tenantId, grn)`**: Performs idempotency check using `processingId`, updates the received quantities in the PO, computes inventory updates, and generates financial ledger records.
- **`executeThreeWayMatch(tenantId, poId, grnId, invoiceId)`**: Computes discrepancies among ordered, received, and invoiced amounts.
- **`calculateAnalytics(tenantId, timeRange)`**: Computes spend KPIs, averages delivery lead times, savings metrics, and category ratios.
