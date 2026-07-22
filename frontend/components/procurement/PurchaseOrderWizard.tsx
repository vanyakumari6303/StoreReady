"use client";

import React, { useState } from "react";
import type { POLineItem, EnterpriseSupplier } from "@/lib/procurement/types";
import { generateId } from "@/lib/procurement/engine/helpers";

interface Props {
  suppliers: EnterpriseSupplier[];
  onSave: (supplierId: string, items: POLineItem[], notes: string) => void;
  onCancel: () => void;
}

export default function PurchaseOrderWizard({ suppliers, onSave, onCancel }: Props) {
  const [supplierId, setSupplierId] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<POLineItem[]>([
    {
      id: generateId("li"),
      productId: "",
      productName: "",
      quantity: 1,
      unitCost: 0,
      receivedQuantity: 0,
      rejectedQuantity: 0,
      damagedQuantity: 0,
    },
  ]);

  const addItem = () =>
    setItems([
      ...items,
      {
        id: generateId("li"),
        productId: "",
        productName: "",
        quantity: 1,
        unitCost: 0,
        receivedQuantity: 0,
        rejectedQuantity: 0,
        damagedQuantity: 0,
      },
    ]);

  const removeItem = (idx: number) => setItems(items.filter((_, i) => i !== idx));

  const updateItem = (idx: number, field: string, value: unknown) => {
    setItems(items.map((item, i) => (i === idx ? { ...item, [field]: value } : item)));
  };

  const activeSuppliers = suppliers.filter((s) => s.status === "active");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="po-wizard-title">
      <div className="w-full max-w-2xl bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-zinc-200 dark:border-zinc-700 overflow-hidden max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between sticky top-0 bg-white dark:bg-zinc-900 z-10">
          <h2 id="po-wizard-title" className="text-lg font-bold text-zinc-900 dark:text-zinc-50">Create Purchase Order</h2>
          <button onClick={onCancel} className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800" aria-label="Close wizard">
            <svg className="w-5 h-5 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Form Body */}
        <div className="px-6 py-5 space-y-4">
          {/* Supplier Select */}
          <div>
            <label className="text-xs font-medium text-zinc-500 mb-1 block">Supplier *</label>
            <select
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm focus:ring-2 focus:ring-indigo-500/40"
            >
              <option value="">Select a supplier...</option>
              {activeSuppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} — {s.category || "General"}
                </option>
              ))}
            </select>
          </div>

          {/* Line Items */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-zinc-500">Line Items</label>
              <button onClick={addItem} className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold hover:underline">
                + Add Item
              </button>
            </div>

            <div className="space-y-2">
              {items.map((item, idx) => (
                <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    className="col-span-6 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm"
                    placeholder="Product Name"
                    value={item.productName}
                    onChange={(e) => updateItem(idx, "productName", e.target.value)}
                  />
                  <input
                    className="col-span-2 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm text-right"
                    type="number"
                    min="1"
                    placeholder="Qty"
                    value={item.quantity}
                    onChange={(e) => updateItem(idx, "quantity", parseInt(e.target.value) || 0)}
                  />
                  <input
                    className="col-span-2 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm text-right"
                    type="number"
                    min="0"
                    placeholder="Unit Cost"
                    value={item.unitCost}
                    onChange={(e) => updateItem(idx, "unitCost", parseFloat(e.target.value) || 0)}
                  />
                  <div className="col-span-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-zinc-500">
                      ₹{(item.quantity * item.unitCost).toLocaleString()}
                    </span>
                    {items.length > 1 && (
                      <button onClick={() => removeItem(idx)} className="text-red-500 hover:text-red-650 ml-1 text-sm" aria-label="Remove item">
                        ✕
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="text-xs font-medium text-zinc-500 mb-1 block">Internal Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm resize-none"
              placeholder="Specify requirements or terms..."
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-zinc-100 dark:border-zinc-800 flex justify-end gap-2">
          <button onClick={onCancel} className="px-4 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-650 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800">
            Cancel
          </button>
          <button
            onClick={() => onSave(supplierId, items.map((i) => ({ ...i, productId: i.productId || generateId("prod") })), notes)}
            disabled={!supplierId || items.every((i) => !i.productName)}
            className="px-4 py-2 text-sm rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 font-medium transition-colors disabled:opacity-50"
          >
            Create PO
          </button>
        </div>
      </div>
    </div>
  );
}
