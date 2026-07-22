// ─────────────────────────────────────────────────────────────
// StoreReady Milestone 14 — Reporting & Business Intelligence
// Core Types and Interface Definitions
// ─────────────────────────────────────────────────────────────

export interface DashboardFilters {
  tenantId: string;
  dateFrom: string;
  dateTo: string;
  storeId?: string;
  warehouseId?: string;
  cashierId?: string;
  supplierId?: string;
  customerId?: string;
  categoryId?: string;
  brandId?: string;
  paymentMethod?: string;
  tags?: string[];
}

export type DashboardType =
  | "executive"
  | "sales"
  | "inventory"
  | "finance"
  | "crm"
  | "procurement"
  | "pos";

export interface DashboardSnapshot {
  id: string;
  tenantId: string;
  dashboardType: DashboardType;
  generatedAt: string;
  expiresAt: string;
  filters: DashboardFilters;
  data: unknown;
}

export interface ExecutiveKPIs {
  overallRevenue: number;
  operatingProfit: number;
  inventoryInvestment: number;
  customerGrowthRate: number; // percentage
  supplierPerformanceIndex: number; // 0-100 score
  businessHealthScore: number; // 0-100 index
  timestamp: string;
}

export interface PerformanceForecast {
  metricName: string;
  historicalValues: number[];
  projectedValues: number[];
  trendDirection: "up" | "down" | "flat";
}

// ───── Future Types Envelopes (Types Only) ─────

export interface ScheduledReport {
  id: string;
  name: string;
  cronExpression: string;
  recipients: string[];
}

export interface DashboardTemplate {
  id: string;
  title: string;
  layoutGrid: string;
}

export interface AlertRule {
  id: string;
  metricKey: string;
  thresholdOperator: "gt" | "lt" | "eq";
  thresholdValue: number;
}

export interface KPIThreshold {
  kpiCode: string;
  warningLevel: number;
  criticalLevel: number;
}

export interface ExternalBIConnector {
  connectorType: "powerbi" | "tableau" | "generic_webhook";
  endpointUrl: string;
}

export interface WarehouseSync {
  lastSyncTime: string;
  status: "idle" | "syncing" | "failed";
}

export interface AIInsight {
  insightId: string;
  confidenceScore: number;
  recommendedAction: string;
}

// ───── Event Catalog types ─────

export type ReportingEventType =
  | "REPORT_GENERATED"
  | "REPORT_EXPORTED"
  | "FORECAST_COMPLETED"
  | "CACHE_CREATED"
  | "CACHE_INVALIDATED"
  | "KPI_UPDATED"
  | "DASHBOARD_REFRESHED";

export interface ReportingEvent {
  type: ReportingEventType;
  timestamp: string;
  tenantId: string;
  payload: Record<string, unknown>;
}

// ───── Repository & Engine Interfaces ─────

export interface ReportingExecutionTrace {
  step: string;
  before: unknown;
  after: unknown;
  description: string;
}

export interface ReportingCalculationResult {
  success: boolean;
  snapshot?: DashboardSnapshot;
  trace: ReportingExecutionTrace[];
  errors: string[];
  metadata: {
    processingTimeMs: number;
    repositoryReads: number;
    repositoryWrites: number;
    cacheHit: boolean;
  };
}

export interface IReportingRepository {
  getSnapshot(tenantId: string, type: DashboardType, filters: DashboardFilters): Promise<DashboardSnapshot | null>;
  saveSnapshot(tenantId: string, snapshot: DashboardSnapshot): Promise<DashboardSnapshot>;
  clearCache(tenantId: string): Promise<void>;
  subscribe(callback: () => void): () => void;
}

export interface IReportingEngine {
  getDashboardSummary(tenantId: string, type: DashboardType, filters: DashboardFilters): Promise<ReportingCalculationResult>;
  simulateDashboard(tenantId: string, type: DashboardType, filters: DashboardFilters): Promise<ReportingCalculationResult>;
  generateForecast(tenantId: string, metric: string): Promise<PerformanceForecast>;
  exportReport(tenantId: string, format: "pdf" | "csv" | "excel", data: Record<string, unknown>[]): Promise<string>;
}
