# Reporting & BI Dashboards Verification Matrix

This matrix documents the verification results of Reporting scenarios.

---

## 🧪 Scenarios Matrix

| Scenario | Expected Result | Status |
| :--- | :--- | :--- |
| **Sales Aggregation** | Aggregates Revenue, ordersCount, and AOV from sales orders. | **Passed** |
| **Inventory Turnover** | Aggregates total stock value and identifies low stock alerts. | **Passed** |
| **Procurement Costs** | Summarizes PO spend volumes and supplier lead time index. | **Passed** |
| **Finance Aggregation** | Bridges Working Capital and margins calculations from GL. | **Passed** |
| **CRM Integration** | Summarizes Customer CLV and health scores metrics. | **Passed** |
| **POS Integration** | Summarizes POS terminals cashier totals summaries. | **Passed** |
| **Forecasting Model** | Generates moving averages trend projections. | **Passed** |
| **Plain-Text Export** | Generates formatted CSV and Excel data blocks output. | **Passed** |
| **Dashboard Caching** | Cache snapshot expires correctly; triggers refresh reload. | **Passed** |
| **Multi-Tenant Filter** | Isolates profiles and account values by active tenantIds. | **Passed** |
