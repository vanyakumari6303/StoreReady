"use client";

import React, { useState } from "react";
import type { PurchaseOrder } from "@/lib/procurement/types";
import ProcurementStatusBadge from "./ProcurementStatusBadge";

interface Props {
  purchaseOrders: PurchaseOrder[];
  onView: (po: PurchaseOrder) => void;
  onDuplicate: (po: PurchaseOrder) => void;
  onCancel: (po: PurchaseOrder) => void;
}

export default function PurchaseOrderTable({ purchaseOrders, onView, onDuplicate, onCancel }: Props) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const filtered = purchaseOrders
    .filter((po) => {
      if (statusFilter !== "all" && po.status !== statusFilter) return false;
      const term = searchTerm.toLowerCase();
      return (
        po.poNumber.toLowerCase().includes(term) ||
        po.supplierName.toLowerCase().includes(term)
      );
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const statuses = ["all", "draft", "pending_approval", "approved", "sent", "partially_received", "received", "closed", "cancelled"];

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <input
            type="text"
            placeholder="Search POs by number or supplier..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-4 py-2.5 pl-10 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          />
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
        >
          {statuses.map((s) => (
            <option key={s} value={s}>{s === "all" ? "All Statuses" : s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-zinc-50 dark:bg-zinc-900/60 text-zinc-500 dark:text-zinc-400 text-xs uppercase tracking-wider">
              <th className="px-4 py-3 text-left">PO Number</th>
              <th className="px-4 py-3 text-left">Supplier</th>
              <th className="px-4 py-3 text-center">Items</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-left">Expected</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-zinc-400">
                  No purchase orders found.
                </td>
              </tr>
            ) : (
              filtered.map((po) => (
                <tr key={po.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-850/30 transition-colors">
                  <td className="px-4 py-3">
                    <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">{po.poNumber}</span>
                  </td>
                  <td className="px-4 py-3 text-zinc-700 dark:text-zinc-200">{po.supplierName}</td>
                  <td className="px-4 py-3 text-center text-zinc-500">{po.lineItems.length}</td>
                  <td className="px-4 py-3 text-right font-semibold text-zinc-900 dark:text-zinc-50">
                    ₹{po.totalAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </td>
                  <td className="px-4 py-3">
                    <ProcurementStatusBadge status={po.status} type="po" />
                  </td>
                  <td className="px-4 py-3 text-xs text-zinc-500">
                    {po.expectedDeliveryDate
                      ? new Date(po.expectedDeliveryDate).toLocaleDateString()
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => onView(po)}
                        className="px-2 py-1 text-xs rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 transition-colors"
                      >
                        View
                      </button>
                      <button
                        onClick={() => onDuplicate(po)}
                        className="px-2 py-1 text-xs rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 transition-colors"
                      >
                        Copy
                      </button>
                      {!["closed", "cancelled", "received"].includes(po.status) && (
                        <button
                          onClick={() => onCancel(po)}
                          className="px-2 py-1 text-xs rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 transition-colors"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="text-xs text-zinc-400 text-right">
        Showing {filtered.length} of {purchaseOrders.length} purchase orders
      </div>
    </div>
  );
}
