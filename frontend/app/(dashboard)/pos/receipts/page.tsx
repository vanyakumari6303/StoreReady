"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PageHeader, useToast } from "@/components/ui";
import { LocalPosRepository } from "@/lib/pos/pos-repository";
import type { ReceiptData } from "@/lib/pos/types";
import ReceiptPreview from "@/components/pos/ReceiptPreview";

const repository = new LocalPosRepository();

export default function PosReceiptsPage() {
  const { toast } = useToast();
  const [receipts, setReceipts] = useState<ReceiptData[]>([]);
  const [activeReceipt, setActiveReceipt] = useState<ReceiptData | null>(null);

  const tenantId = typeof window !== "undefined" ? localStorage.getItem("auth_tenant") || "default" : "default";

  const loadReceipts = useCallback(async () => {
    try {
      const data = await repository.getAllReceipts(tenantId);
      setReceipts(data);
    } catch {
      toast("Failed to load POS transaction history.", "error");
    }
  }, [tenantId, toast]);

  useEffect(() => {
    loadReceipts();
  }, [loadReceipts]);

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="Transaction Receipts Ledger" subtitle={`${receipts.length} transactions processed`} />

      <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-zinc-50 dark:bg-zinc-900/60 text-zinc-500 text-xs uppercase tracking-wider text-left border-b border-zinc-200 dark:border-zinc-800">
              <th className="px-4 py-3">Receipt Number</th>
              <th className="px-4 py-3">Invoice Number</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3 text-right">Items</th>
              <th className="px-4 py-3 text-right">Total Amount</th>
              <th className="px-4 py-3 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {receipts.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-zinc-400">
                  No sales transactions recorded yet.
                </td>
              </tr>
            ) : (
              receipts.map((r) => (
                <tr key={r.receiptNumber} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-850/30">
                  <td className="px-4 py-3 font-mono font-semibold text-indigo-650 dark:text-indigo-400">{r.receiptNumber}</td>
                  <td className="px-4 py-3 font-mono text-zinc-600 dark:text-zinc-300">{r.invoiceNumber}</td>
                  <td className="px-4 py-3 text-xs text-zinc-400">{new Date(r.date).toLocaleString()}</td>
                  <td className="px-4 py-3 text-right text-zinc-500">{r.items.length}</td>
                  <td className="px-4 py-3 text-right font-bold text-zinc-900 dark:text-zinc-50">₹{r.total.toLocaleString()}</td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => setActiveReceipt(r)}
                      className="px-2.5 py-1 text-xs rounded-lg bg-zinc-100 hover:bg-zinc-250 text-zinc-650 dark:text-zinc-300 font-semibold"
                    >
                      View Receipt
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {activeReceipt && (
        <ReceiptPreview receipt={activeReceipt} onClose={() => setActiveReceipt(null)} />
      )}
    </div>
  );
}
