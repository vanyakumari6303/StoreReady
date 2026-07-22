// ─────────────────────────────────────────────────────────────
// Reporting & BI Feature Flags Configuration
// Toggles BI modules dynamically
// ─────────────────────────────────────────────────────────────

export interface ReportingFeatureFlags {
  ExecutiveDashboard: boolean;
  Forecasting: boolean;
  ScheduledReports: boolean;
  PDFExport: boolean;
  ExcelExport: boolean;
  CSVExport: boolean;
  PrintReports: boolean;
  Benchmarking: boolean;
  AdvancedKPIs: boolean;
  DashboardCaching: boolean;
}

export const defaultReportingFeatureFlags: ReportingFeatureFlags = {
  ExecutiveDashboard: true,
  Forecasting: true,
  ScheduledReports: true,
  PDFExport: true,
  ExcelExport: true,
  CSVExport: true,
  PrintReports: true,
  Benchmarking: true,
  AdvancedKPIs: true,
  DashboardCaching: true,
};

class FeatureFlagsRegistry {
  private flags = { ...defaultReportingFeatureFlags };

  public get(key: keyof ReportingFeatureFlags): boolean {
    return this.flags[key];
  }

  public set(key: keyof ReportingFeatureFlags, value: boolean): void {
    this.flags[key] = value;
  }

  public getAll(): ReportingFeatureFlags {
    return { ...this.flags };
  }
}

export const reportingFeatureFlags = new FeatureFlagsRegistry();
export { FeatureFlagsRegistry };
