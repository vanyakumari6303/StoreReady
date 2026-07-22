/**
 * StoreReady Export & Print Utilities — lib/analytics/analytics-export.ts
 *
 * Implements client-side Excel generation, CSV, and Print-Friendly Report engines.
 */

import { formatCurrency } from "@/lib/utils/currency";

interface PrintReportData {
  title: string;
  generatedAt: string;
  timeFilter: string;
  summaryMetrics: { label: string; value: string }[];
  tables: {
    title: string;
    headers: string[];
    rows: (string | number)[][];
  }[];
}

// ─── Print-Friendly PDF Report ──────────────────────────────────────────────
export function printFriendlyReport(data: PrintReportData): void {
  const win = window.open("", "_blank");
  if (!win) {
    alert("Pop-up blocker prevented opening report print view.");
    return;
  }

  const kpisHtml = data.summaryMetrics
    .map(
      (m) => `
      <div class="kpi-card">
        <div class="kpi-label">${m.label}</div>
        <div class="kpi-value">${m.value}</div>
      </div>
    `
    )
    .join("");

  const tablesHtml = data.tables
    .map(
      (t) => `
      <div class="section-container">
        <h3 class="section-title">${t.title}</h3>
        <table class="report-table">
          <thead>
            <tr>
              ${t.headers.map((h) => `<th>${h}</th>`).join("")}
            </tr>
          </thead>
          <tbody>
            ${t.rows
              .map(
                (r) => `
              <tr>
                ${r.map((cell) => `<td>${cell}</td>`).join("")}
              </tr>
            `
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `
    )
    .join("");

  win.document.write(`
    <html>
      <head>
        <title>${data.title}</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            color: #2d3748;
            margin: 0;
            padding: 40px;
            line-height: 1.5;
            background-color: #ffffff;
          }
          .header {
            border-bottom: 2px solid #e2e8f0;
            padding-bottom: 20px;
            margin-bottom: 30px;
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
          }
          .title {
            margin: 0;
            font-size: 26px;
            font-weight: 800;
            color: #1a202c;
          }
          .meta {
            text-align: right;
            font-size: 12px;
            color: #718096;
            font-weight: 500;
          }
          .kpi-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 20px;
            margin-bottom: 35px;
          }
          .kpi-card {
            border: 1px solid #edf2f7;
            padding: 15px 20px;
            border-radius: 12px;
            background-color: #f8fafc;
          }
          .kpi-label {
            font-size: 11px;
            text-transform: uppercase;
            font-weight: 700;
            color: #718096;
            letter-spacing: 0.5px;
            margin-bottom: 4px;
          }
          .kpi-value {
            font-size: 20px;
            font-weight: 800;
            color: #1a202c;
          }
          .section-container {
            margin-bottom: 40px;
            page-break-inside: avoid;
          }
          .section-title {
            font-size: 16px;
            font-weight: 800;
            color: #2d3748;
            border-bottom: 1px solid #edf2f7;
            padding-bottom: 8px;
            margin-top: 0;
            margin-bottom: 15px;
          }
          .report-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 12px;
          }
          .report-table th {
            text-align: left;
            padding: 10px 12px;
            background-color: #f7fafc;
            border-bottom: 2px solid #edf2f7;
            font-weight: 700;
            color: #4a5568;
          }
          .report-table td {
            padding: 10px 12px;
            border-bottom: 1px solid #edf2f7;
            color: #4a5568;
          }
          .report-table tr:last-child td {
            border-bottom: 0;
          }
          .disclaimer {
            margin-top: 40px;
            font-size: 10px;
            color: #a0aec0;
            text-align: center;
            border-top: 1px solid #edf2f7;
            padding-top: 15px;
          }
          @media print {
            body {
              padding: 0;
            }
            .kpi-card {
              background-color: #ffffff !important;
              border: 1px solid #e2e8f0 !important;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            .report-table th {
              background-color: #f7fafc !important;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h1 class="title">${data.title}</h1>
            <div style="font-size: 13px; color: #4a5568; margin-top: 4px; font-weight: 600;">
              Filter Context: ${data.timeFilter}
            </div>
          </div>
          <div class="meta">
            <div>Exported: ${data.generatedAt}</div>
            <div style="margin-top: 2px;">System: StoreReady Business Intelligence</div>
          </div>
        </div>

        <div class="kpi-grid">
          ${kpisHtml}
        </div>

        ${tablesHtml}

        <div class="disclaimer">
          StoreReady Analytics Report. Estimated metrics, linear regression forecasts, and calculations are computed client-side.
        </div>
      </body>
    </html>
  `);

  win.document.close();
  win.focus();
  setTimeout(() => {
    win.print();
  }, 500);
}

// ─── Excel Spreadsheet Generator ──────────────────────────────────────────
export function exportToExcel(data: PrintReportData, filename: string): void {
  const kpisRows = data.summaryMetrics
    .map((m) => `<tr><td style="font-weight:bold;background:#F0F4F8;">${m.label}</td><td>${m.value}</td></tr>`)
    .join("");

  const tablesHtml = data.tables
    .map(
      (t) => `
      <table border="1" style="border-collapse:collapse;margin-top:20px;">
        <thead>
          <tr style="background:#8CC0EB;color:#2D3748;font-weight:bold;">
            <th colspan="${t.headers.length}" style="font-size:14px;padding:8px;">${t.title}</th>
          </tr>
          <tr style="background:#E2E8F0;font-weight:bold;">
            ${t.headers.map((h) => `<th style="padding:6px;">${h}</th>`).join("")}
          </tr>
        </thead>
        <tbody>
          ${t.rows
            .map(
              (r) => `
            <tr>
              ${r.map((cell) => `<td style="padding:6px;">${cell}</td>`).join("")}
            </tr>
          `
            )
            .join("")}
        </tbody>
      </table>
    `
    )
    .join("<br/>");

  const fullHtml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8"/>
        <!--[if gte mso 9]>
        <xml>
          <x:ExcelWorkbook>
            <x:ExcelWorksheets>
              <x:ExcelWorksheet>
                <x:Name>Analytics Report</x:Name>
                <x:WorksheetOptions>
                  <x:DisplayGridlines/>
                </x:WorksheetOptions>
              </x:ExcelWorksheet>
            </x:ExcelWorksheets>
          </x:ExcelWorkbook>
        </xml>
        <![endif]-->
      </head>
      <body>
        <h2>${data.title}</h2>
        <p><b>Filter Period:</b> ${data.timeFilter}<br/><b>Export Date:</b> ${data.generatedAt}</p>
        
        <table border="1" style="border-collapse:collapse;">
          <tr style="background:#BFDDF0;font-weight:bold;"><th colspan="2" style="padding:6px;">Executive Metrics</th></tr>
          ${kpisRows}
        </table>
        
        <br/>
        ${tablesHtml}
      </body>
    </html>
  `;

  const blob = new Blob([fullHtml], { type: "application/vnd.ms-excel" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".xls") ? filename : `${filename}.xls`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
