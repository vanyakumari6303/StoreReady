# Reporting & BI Dashboards Sequence Diagram

The sequence trace of a dashboard summary aggregation run is resolved as follows:

```
DashboardPage    ReportingEngine      ReportingRepository     SalesAdapter     FinanceAdapter
      │                │                      │                    │                 │
      │──GetSummary(f)►│                      │                    │                 │
      │                │──getSnapshot(f)─────►│                    │                 │
      │                │◄─Null (Cache Miss)───│                    │                 │
      │                │                      │                    │                 │
      │                │──summarizeSales(f)───────────────────────►│                 │
      │                │◄─Sales Metrics Result─────────────────────│                 │
      │                │                                           │                 │
      │                │──summarizeFinance(f)───────────────────────────────────────►│
      │                │◄─Finance Metrics Result─────────────────────────────────────│
      │                │                      │                    │                 │
      │                │──saveSnapshot(snap)─►│                    │                 │
      │                │◄─Saved Snapshot──────│                    │                 │
      │                │                      │                    │                 │
      │◄─DashboardData─│                      │                    │                 │
```
