# Extending Reporting & BI Dashboards

This document details how to extend the general reporting KPI calculations and segments.

---

## 📈 1. Adding a New Executive Health Metric

1. Update the calculations in `calculateBusinessHealth` inside `lib/reporting/engine/kpis.ts`:
   ```typescript
   const customMetricScore = Math.min(100, Math.max(0, Math.round(customValue * 10)));
   ```
2. Update the `HealthScoreRollup` model inside `lib/reporting/types.ts` to include the new field.

---

## 🖨️ 2. Adding a New Custom Report Formatter Exporter

1. Add a new formatting method class to `ReportExporter` inside `lib/reporting/engine/exports.ts`:
   ```typescript
   public toHTML(data: any): string {
     return `<html><body>${JSON.stringify(data)}</body></html>`;
   }
   ```
