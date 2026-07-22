"use client";

import React, { useState, useEffect } from "react";
import type { ThreeWayMatchResult, PurchaseOrder, GoodsReceiptNote, SupplierInvoice } from "@/lib/procurement/types";

interface Props {
  matches: ThreeWayMatchResult[];
  purchaseOrders: PurchaseOrder[];
  goodsReceipts: GoodsReceiptNote[];
  invoices: SupplierInvoice[];
  onTriggerMatch: (poId: string, grnId: string, invoiceId: string) => void;
}

export default function InvoiceMatchingView({ matches, purchaseOrders, goodsReceipts, invoices, onTriggerMatch }: Props) {
  const [selectedPOId, setSelectedPOId] = useState("");
  const [selectedGRNId, setSelectedGRNId] = useState("");
  const [selectedInvoiceId, setSelectedInvoiceId] = useState("");

  const filteredGRNs = goodsReceipts.filter((g) => g.purchaseOrderId === selectedPOId);
  const filteredInvoices = invoices.filter((i) => i.purchaseOrderId === selectedPOId);

  return (
    <div className="space-y-6">
      {/* Run 3-Way Match Block */}
      <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4">
        <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Run Three-Way Match Audit</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="text-xs text-zinc-500 mb-1 block">1. Purchase Order</label>
            <select
              value={selectedPOId}
              onChange={(e) => {
                setSelectedPOId(e.target.value);
                setSelectedGRNId("");
                setSelectedInvoiceId("");
              }}
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm focus:outline-none"
            >
              <option value="">Select PO...</option>
              {purchaseOrders.filter(po => ["received", "closed"].includes(po.status)).map((po) => (
                <option key={po.id} value={po.id}>{po.poNumber} — {po.supplierName}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs text-zinc-500 mb-1 block">2. Goods Receipt (GRN)</label>
            <select
              value={selectedGRNId}
              disabled={!selectedPOId}
              onChange={(e) => setSelectedGRNId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-850 text-sm focus:outline-none disabled:opacity-50"
            >
              <option value="">Select GRN...</option>
              {filteredGRNs.map((g) => (
                <option key={g.id} value={g.id}>{g.grnNumber} ({new Date(g.receivedAt).toLocaleDateString()})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs text-zinc-500 mb-1 block">3. Supplier Invoice</label>
            <select
              value={selectedInvoiceId}
              disabled={!selectedPOId}
              onChange={(e) => setSelectedInvoiceId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-850 text-sm focus:outline-none disabled:opacity-50"
            >
              <option value="">Select Invoice...</option>
              {filteredInvoices.map((i) => (
                <option key={i.id} value={i.id}>{i.invoiceNumber} (₹{i.totalAmount.toLocaleString()})</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            onClick={() => onTriggerMatch(selectedPOId, selectedGRNId, selectedInvoiceId)}
            disabled={!selectedPOId || !selectedGRNId || !selectedInvoiceId}
            className="px-4 py-2 text-sm font-semibold rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
          >
            Audit Matching
          </button>
        </div>
      </div>

      {/* Matching History Ledger */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-100 dark:border-zinc-800">
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Match Audit History</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-zinc-50 dark:bg-zinc-900/60 text-zinc-500 text-xs uppercase tracking-wider">
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Audited At</th>
                <th className="px-4 py-3 text-left">Discrepancies</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {matches.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-10 text-center text-zinc-400">
                    No matching runs recorded yet.
                  </td>
                </tr>
              ) : (
                matches.map((m) => (
                  <tr key={m.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-850/30">
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        m.status === "matched"
                          ? "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700"
                          : m.status === "discrepancy_resolved"
                          ? "bg-amber-100 dark:bg-amber-900/30 text-amber-700"
                          : "bg-red-100 dark:bg-red-900/30 text-red-700"
                      }`}>
                        {m.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-zinc-500 text-xs">{new Date(m.matchedAt).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      {m.discrepancies.length === 0 ? (
                        <span className="text-emerald-600 text-xs font-medium">None (Perfect match)</span>
                      ) : (
                        <ul className="list-disc pl-4 text-xs text-red-500 space-y-0.5">
                          {m.discrepancies.map((d, i) => <li key={i}>{d}</li>)}
                        </ul>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
