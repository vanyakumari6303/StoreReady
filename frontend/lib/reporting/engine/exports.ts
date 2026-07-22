// ─────────────────────────────────────────────────────────────
// BI Export Engine
// Generates Plain-text CSV and Excel block format data
// ─────────────────────────────────────────────────────────────

export class ReportExporter {
  /**
   * Translates JSON records to CSV strings.
   */
  public toCSV(data: Record<string, unknown>[]): string {
    if (!data || !Array.isArray(data) || data.length === 0) {
      return "No data available";
    }
    const headers = Object.keys(data[0]);
    const headerRow = headers.join(",");
    const rows = data.map((row) =>
      headers.map((h) => JSON.stringify(row[h] ?? "")).join(",")
    );
    return [headerRow, ...rows].join("\n");
  }

  /**
   * Translates JSON records to Excel compatible blocks.
   */
  public toExcel(data: Record<string, unknown>[]): string {
    return `=== Excel Export Block ===\nGenerated At: ${new Date().toISOString()}\n\n${this.toCSV(data)}`;
  }
}
export const reportExporter = new ReportExporter();
