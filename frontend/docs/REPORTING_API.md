# Reporting & BI Dashboards API

The following API signatures are supported by the `ReportingEngine` module.

---

## 🏛️ Interfaces

### 1. `IReportingEngine`
```typescript
export interface IReportingEngine {
  getDashboardSummary(tenantId: string, type: DashboardType, filters: DashboardFilters): Promise<ReportingCalculationResult>;
  simulateDashboard(tenantId: string, type: DashboardType, filters: DashboardFilters): Promise<ReportingCalculationResult>;
  generateForecast(tenantId: string, metric: string): Promise<PerformanceForecast>;
  exportReport(tenantId: string, format: "pdf" | "csv" | "excel", data: any): Promise<string>;
}
```

### 2. `IReportingRepository`
```typescript
export interface IReportingRepository {
  getSnapshot(tenantId: string, type: DashboardType, filters: DashboardFilters): Promise<DashboardSnapshot | null>;
  saveSnapshot(tenantId: string, snapshot: DashboardSnapshot): Promise<DashboardSnapshot>;
  clearCache(tenantId: string): Promise<void>;
  subscribe(callback: () => void): () => void;
}
```
