"use client";

import React, { useState, useEffect } from "react";
import type { PurchaseOrder, GRNLineItem } from "@/lib/procurement/types";

interface Props {
  purchaseOrders: PurchaseOrder[];
  onSave: (poId: string, items: GRNLineItem[]) => void;
  onCancel: () => void;
}

export default function GoodsReceiptWizard({ purchaseOrders, onSave, onCancel }: Props) {
  const receivablePOs = purchaseOrders.filter((po) =>
    ["approved", "sent", "partially_received"].includes(po.status)
  );

  const [selectedPOId, setSelectedPOId] = useState("");
  const [items, setItems] = useState<GRNLineItem[]>([]);

  const selectedPO = receivablePOs.find((po) => po.id === selectedPOId);

  useEffect(() => {
    if (selectedPO) {
      setItems(
        selectedPO.lineItems.map((li) => ({
          productId: li.productId,
          productName: li.productName,
          orderedQuantity: li.quantity,
          receivedQuantity: li.quantity - (li.receivedQuantity || 0),
          rejectedQuantity: 0,
          damagedQuantity: 0,
          acceptedQuantity: li.quantity - (li.receivedQuantity || 0),
        }))
      );
    }
  }, [selectedPOId]);

  const updateItem = (idx: number, field: string, value: number) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const updated = { ...item, [field]: value };
        updated.acceptedQuantity = Math.max(
          0,
          updated.receivedQuantity - updated.rejectedQuantity - updated.damagedQuantity
        );
        return updated;
      })
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="grn-wizard-title">
      <div className="w-full max-w-3xl bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-zinc-200 dark:border-zinc-700 overflow-hidden max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between sticky top-0 bg-white dark:bg-zinc-900 z-10">
          <h2 id="grn-wizard-title" className="text-lg font-bold text-zinc-900 dark:text-zinc-50">Goods Receipt Wizard</h2>
          <button onClick={onCancel} className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800" aria-label="Close">
            <svg className="w-5 h-5 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-4">
          {/* PO Select */}
          <div>
            <label className="text-xs font-medium text-zinc-500 mb-1 block">Purchase Order *</label>
            <select
              value={selectedPOId}
              onChange={(e) => setSelectedPOId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm focus:ring-2 focus:ring-indigo-500/40"
            >
              <option value="">Select an approved PO to receive...</option>
              {receivablePOs.map((po) => (
                <option key={po.id} value={po.id}>
                  {po.poNumber} — {po.supplierName} (Total: ₹{po.totalAmount.toLocaleString()})
                </option>
              ))}
            </select>
          </div>

          {/* Items Form */}
          {selectedPO && items.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Line Items Mapping</h4>
              <div className="overflow-x-auto border border-zinc-150 dark:border-zinc-800 rounded-xl">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-zinc-50 dark:bg-zinc-900/60 text-xs text-zinc-400">
                      <th className="px-3 py-2 text-left">Product</th>
                      <th className="px-3 py-2 text-right">Ordered</th>
                      <th className="px-3 py-2 text-right">Received</th>
                      <th className="px-3 py-2 text-right">Rejected</th>
                      <th className="px-3 py-2 text-right">Damaged</th>
                      <th className="px-3 py-2 text-right">Accepted</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-850">
                    {items.map((item, idx) => (
                      <tr key={item.productId}>
                        <td className="px-3 py-2 font-medium text-zinc-700 dark:text-zinc-200">{item.productName}</td>
                        <td className="px-3 py-2 text-right text-zinc-500">{item.orderedQuantity}</td>
                        <td className="px-3 py-2 text-right">
                          <input
                            type="number"
                            min="0"
                            value={item.receivedQuantity}
                            onChange={(e) => updateItem(idx, "receivedQuantity", parseInt(e.target.value) || 0)}
                            className="w-16 px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm text-right focus:outline-none"
                          />
                        </td>
                        <td className="px-3 py-2 text-right">
                          <input
                            type="number"
                            min="0"
                            value={item.rejectedQuantity}
                            onChange={(e) => updateItem(idx, "rejectedQuantity", parseInt(e.target.value) || 0)}
                            className="w-16 px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm text-right focus:outline-none"
                          />
                        </td>
                        <td className="px-3 py-2 text-right">
                          <input
                            type="number"
                            min="0"
                            value={item.damagedQuantity}
                            onChange={(e) => updateItem(idx, "damagedQuantity", parseInt(e.target.value) || 0)}
                            className="w-16 px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm text-right focus:outline-none"
                          />
                        </td>
                        <td className="px-3 py-2 text-right font-bold text-emerald-600">
                          {item.acceptedQuantity}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-zinc-100 dark:border-zinc-800 flex justify-end gap-2">
          <button onClick={onCancel} className="px-4 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800">
            Cancel
          </button>
          <button
            onClick={() => onSave(selectedPOId, items)}
            disabled={!selectedPOId || items.length === 0}
            className="px-4 py-2 text-sm rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 font-medium transition-colors disabled:opacity-50"
          >
            Process GRN
          </button>
        </div>
      </div>
    </div>
  );
}
