"use client";

import React, { useState } from "react";
import { X, FileText, Download, CheckSquare, Square } from "lucide-react";
import {
  exportAllJSON,
  exportAllCSV,
  exportRevenueCSV,
  exportProductsCSV,
  exportOrderStatusCSV,
  exportToExcel,
  printFriendlyReport,
} from "@/lib/analytics";
import { formatCurrency } from "@/lib/utils/currency";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  payload: {
    revenue: any;
    topProducts: any[];
    categoryRevenue: any[];
    orderStatus: any[];
    customerMetrics: any;
    inventoryMetrics: any;
    rangeLabel: string;
  };
}

export default function ExportReportModal({ isOpen, onClose, payload }: Props) {
  const [sections, setSections] = useState({
    revenue: true,
    products: true,
    orderStatus: true,
    customers: true,
    inventory: true,
  });
  const [format, setFormat] = useState<"csv" | "json" | "excel" | "print">("csv");

  if (!isOpen) return null;

  const toggleSection = (key: keyof typeof sections) => {
    setSections((s) => ({ ...s, [key]: !s[key] }));
  };

  const handleExport = () => {
    const exportedAt = new Date().toLocaleString("en-IN");

    // 1. Construct general payload for standard CSV exports
    const csvPayload = {
      revenue: payload.revenue,
      topProducts: payload.topProducts,
      categoryRevenue: payload.categoryRevenue,
      orderStatus: payload.orderStatus,
      rangeLabel: payload.rangeLabel,
      exportedAt,
    };

    // 2. Build structured Print/Excel Payload
    const summaryMetrics = [];
    if (sections.revenue) {
      summaryMetrics.push(
        { label: "Total Revenue", value: formatCurrency(payload.revenue.totalRevenue) },
        { label: "Revenue This Month", value: formatCurrency(payload.revenue.revenueThisMonth) },
        { label: "Total Orders", value: String(payload.revenue.totalOrders) },
        { label: "Average Order Value", value: formatCurrency(payload.revenue.averageOrderValue) }
      );
    }

    const tables = [];
    if (sections.products) {
      tables.push({
        title: "Top Product Performance",
        headers: ["Rank", "Product Name", "Units Sold", "Revenue", "Avg Order Value"],
        rows: payload.topProducts.map((p, idx) => [
          idx + 1,
          p.product_name,
          p.units_sold,
          formatCurrency(p.revenue),
          formatCurrency(p.avg_order_value),
        ]),
      });
    }

    if (sections.orderStatus) {
      tables.push({
        title: "Order Status Distribution",
        headers: ["Status", "Volume", "Share %"],
        rows: payload.orderStatus.map((s) => [s.status, s.count, `${s.percentage}%`]),
      });
    }

    if (sections.customers) {
      tables.push({
        title: "Customer Segment Distribution",
        headers: ["Segment", "Count", "Percentage"],
        rows: payload.customerMetrics.customerSegments.map((s: any) => [
          s.segment.split(" (")[0],
          s.count,
          `${s.percentage}%`,
        ]),
      });
    }

    if (sections.inventory) {
      tables.push({
        title: "Category Stock Valuation",
        headers: ["Category", "Stock Qty", "Value", "Share %"],
        rows: payload.inventoryMetrics.categoryDistribution.map((c: any) => [
          c.category,
          c.stock,
          formatCurrency(c.value),
          `${c.percentage}%`,
        ]),
      });
    }

    const reportData = {
      title: "StoreReady Executive Intelligence Report",
      generatedAt: exportedAt,
      timeFilter: payload.rangeLabel,
      summaryMetrics,
      tables,
    };

    // 3. Dispatch based on format
    if (format === "print") {
      printFriendlyReport(reportData);
    } else if (format === "excel") {
      exportToExcel(reportData, "storeready_bi_report");
    } else if (format === "json") {
      // Custom JSON structure based on selected sections
      const data: Record<string, any> = {
        meta: {
          report: "StoreReady BI Custom Export",
          period: payload.rangeLabel,
          exported_at: exportedAt,
        },
      };
      if (sections.revenue) data.revenue = payload.revenue;
      if (sections.products) data.products = payload.topProducts;
      if (sections.orderStatus) data.order_status = payload.orderStatus;
      if (sections.customers) data.customer_segments = payload.customerMetrics.customerSegments;
      if (sections.inventory) data.inventory_valuation = payload.inventoryMetrics.categoryDistribution;

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "storeready_bi_export.json";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } else {
      // CSV format
      if (sections.revenue && sections.products && sections.orderStatus) {
        exportAllCSV(csvPayload);
      } else {
        if (sections.revenue) exportRevenueCSV(csvPayload);
        if (sections.products) exportProductsCSV(csvPayload);
        if (sections.orderStatus) exportOrderStatusCSV(csvPayload);
      }
    }

    onClose();
  };

  const noneSelected =
    !sections.revenue &&
    !sections.products &&
    !sections.orderStatus &&
    !sections.customers &&
    !sections.inventory;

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
              Export BI Summary
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-350 hover:bg-zinc-50 dark:hover:bg-zinc-850 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          {/* Select Sections */}
          <div className="space-y-2">
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              Select Data Sections
            </h4>
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {[
                { key: "revenue", label: "Revenue KPI Summary" },
                { key: "products", label: "Product Performance (Top 10)" },
                { key: "orderStatus", label: "Order Status Distribution" },
                { key: "customers", label: "Customer Segments" },
                { key: "inventory", label: "Category Stock Valuation" },
              ].map((item) => {
                const isChecked = sections[item.key as keyof typeof sections];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => toggleSection(item.key as keyof typeof sections)}
                    className="w-full flex items-center gap-2.5 p-2.5 rounded-xl border text-xs font-bold transition-all hover:bg-zinc-50 dark:hover:bg-zinc-950/20"
                    style={{
                      borderColor: isChecked ? "var(--sr-primary)" : "var(--sr-border-subtle)",
                    }}
                  >
                    {isChecked ? (
                      <CheckSquare className="w-4.5 h-4.5 text-[#8CC0EB]" />
                    ) : (
                      <Square className="w-4.5 h-4.5 text-zinc-400" />
                    )}
                    <span className="text-zinc-800 dark:text-zinc-200">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Select Format */}
          <div className="space-y-2">
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              Export Format
            </h4>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                { value: "csv", label: "CSV (.csv)" },
                { value: "excel", label: "Excel (.xls)" },
                { value: "json", label: "JSON (.json)" },
                { value: "print", label: "Print-Friendly PDF" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFormat(opt.value as any)}
                  className={`py-2.5 px-3.5 rounded-xl border font-extrabold transition-all ${
                    format === opt.value
                      ? "bg-zinc-100 dark:bg-zinc-850 text-zinc-950 dark:text-zinc-50"
                      : "text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
                  }`}
                  style={{
                    borderColor: format === opt.value ? "var(--sr-primary)" : "var(--sr-border-subtle)",
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 p-5 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/20 rounded-b-2xl">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-850 text-zinc-750 dark:text-zinc-300 text-xs font-bold transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={noneSelected}
            className="inline-flex items-center justify-center gap-1.5 px-4.5 py-2 rounded-xl bg-indigo-650 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold shadow-lg shadow-indigo-650/15 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Download
          </button>
        </div>
      </div>
    </div>
  );
}
