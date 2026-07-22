"use client";

/**
 * AnalyticsExportModal — Custom modal allowing options for exporting reports.
 * Includes options to export:
 *  - Revenue Summary
 *  - Product Performance
 *  - Order Status Breakdown
 * In formats:
 *  - CSV
 *  - JSON
 */

import React, { useState } from "react";
import { X, FileText, Download, CheckSquare, Square } from "lucide-react";
import {
  ExportPayload,
  exportRevenueCSV,
  exportProductsCSV,
  exportOrderStatusCSV,
  exportAllCSV,
  exportAllJSON,
} from "@/lib/analytics";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  payload: ExportPayload;
}

export default function AnalyticsExportModal({ isOpen, onClose, payload }: Props) {
  const [format, setFormat] = useState<"csv" | "json">("csv");
  const [sections, setSections] = useState({
    revenue: true,
    products: true,
    orderStatus: true,
  });

  if (!isOpen) return null;

  const toggleSection = (key: keyof typeof sections) => {
    setSections((s) => ({ ...s, [key]: !s[key] }));
  };

  const handleExport = () => {
    const exportedAt = new Date().toLocaleString("en-IN");
    const activePayload = {
      ...payload,
      exportedAt,
    };

    if (format === "json") {
      // Export requested sections as a filtered JSON structure
      const data: Record<string, any> = {
        meta: {
          report: "StoreReady Analytics Custom Export",
          period: activePayload.rangeLabel,
          exported_at: exportedAt,
        },
      };

      if (sections.revenue) {
        data.revenue_summary = {
          total_revenue: activePayload.revenue.totalRevenue,
          revenue_this_month: activePayload.revenue.revenueThisMonth,
          total_orders: activePayload.revenue.totalOrders,
          average_order_value: activePayload.revenue.averageOrderValue,
        };
      }
      if (sections.products) {
        data.top_products = activePayload.topProducts;
      }
      if (sections.orderStatus) {
        data.order_status_breakdown = activePayload.orderStatus;
      }

      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `storeready_custom_report.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } else {
      // Export as CSV
      // If all are selected, use exportAllCSV
      if (sections.revenue && sections.products && sections.orderStatus) {
        exportAllCSV(activePayload);
      } else {
        // Individual CSVs
        if (sections.revenue) {
          exportRevenueCSV(activePayload);
        }
        if (sections.products) {
          exportProductsCSV(activePayload);
        }
        if (sections.orderStatus) {
          exportOrderStatusCSV(activePayload);
        }
      }
    }
    onClose();
  };

  const noneSelected = !sections.revenue && !sections.products && !sections.orderStatus;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs">
      <div
        className="relative w-full max-w-md rounded-2xl border bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-2xl animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5" style={{ color: "var(--sr-primary)" }} />
            <h3 className="text-lg font-extrabold text-zinc-900 dark:text-white">
              Export Analytics Report
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-850 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Select Sections */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
              Select Data Sections
            </h4>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => toggleSection("revenue")}
                className="w-full flex items-center gap-3 p-3 rounded-xl border text-sm font-semibold transition-all hover:bg-zinc-50 dark:hover:bg-zinc-950/20"
                style={{
                  borderColor: sections.revenue ? "var(--sr-primary)" : "var(--sr-border-subtle)",
                }}
              >
                {sections.revenue ? (
                  <CheckSquare className="w-5 h-5" style={{ color: "var(--sr-primary)" }} />
                ) : (
                  <Square className="w-5 h-5 text-zinc-400" />
                )}
                <div className="text-left">
                  <p className="text-zinc-950 dark:text-zinc-50">Revenue Summary</p>
                  <p className="text-xs text-zinc-400 font-medium">Revenues, AOV, Monthly & Total KPI metrics</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => toggleSection("products")}
                className="w-full flex items-center gap-3 p-3 rounded-xl border text-sm font-semibold transition-all hover:bg-zinc-50 dark:hover:bg-zinc-950/20"
                style={{
                  borderColor: sections.products ? "var(--sr-primary)" : "var(--sr-border-subtle)",
                }}
              >
                {sections.products ? (
                  <CheckSquare className="w-5 h-5" style={{ color: "var(--sr-primary)" }} />
                ) : (
                  <Square className="w-5 h-5 text-zinc-400" />
                )}
                <div className="text-left">
                  <p className="text-zinc-950 dark:text-zinc-50">Product Performance</p>
                  <p className="text-xs text-zinc-400 font-medium">Units sold, generated revenues, average value</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => toggleSection("orderStatus")}
                className="w-full flex items-center gap-3 p-3 rounded-xl border text-sm font-semibold transition-all hover:bg-zinc-50 dark:hover:bg-zinc-950/20"
                style={{
                  borderColor: sections.orderStatus ? "var(--sr-primary)" : "var(--sr-border-subtle)",
                }}
              >
                {sections.orderStatus ? (
                  <CheckSquare className="w-5 h-5" style={{ color: "var(--sr-primary)" }} />
                ) : (
                  <Square className="w-5 h-5 text-zinc-400" />
                )}
                <div className="text-left">
                  <p className="text-zinc-950 dark:text-zinc-50">Order Status Breakdown</p>
                  <p className="text-xs text-zinc-400 font-medium">Count & percentage of processing states</p>
                </div>
              </button>
            </div>
          </div>

          {/* Select Format */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
              Export Format
            </h4>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFormat("csv")}
                className={`py-3 px-4 rounded-xl border text-sm font-bold transition-all ${
                  format === "csv"
                    ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50"
                    : "text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
                }`}
                style={{
                  borderColor: format === "csv" ? "var(--sr-primary)" : "var(--sr-border-subtle)",
                }}
              >
                CSV Format (.csv)
              </button>

              <button
                type="button"
                onClick={() => setFormat("json")}
                className={`py-3 px-4 rounded-xl border text-sm font-bold transition-all ${
                  format === "json"
                    ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50"
                    : "text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
                }`}
                style={{
                  borderColor: format === "json" ? "var(--sr-primary)" : "var(--sr-border-subtle)",
                }}
              >
                JSON Schema (.json)
              </button>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 p-5 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/20 rounded-b-2xl">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-850 text-zinc-700 dark:text-zinc-300 text-sm font-semibold transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={noneSelected}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold shadow-lg shadow-indigo-600/10 transition-colors"
          >
            <Download className="w-4 h-4" />
            Download
          </button>
        </div>
      </div>
    </div>
  );
}
