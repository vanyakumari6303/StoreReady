"use client";

import React, { useState } from "react";
import type { PaymentRequest } from "@/lib/pos/types";

interface Props {
  totalDue: number;
  onSave: (payments: PaymentRequest[]) => void;
  onCancel: () => void;
}

export default function SplitPaymentDialog({ totalDue, onSave, onCancel }: Props) {
  const [cashAmount, setCashAmount] = useState(0);
  const [cardAmount, setCardAmount] = useState(0);
  const [upiAmount, setUpiAmount] = useState(0);

  const totalAllocated = cashAmount + cardAmount + upiAmount;
  const remaining = Math.max(0, totalDue - totalAllocated);

  function handleSave() {
    const payments: PaymentRequest[] = [];
    if (cashAmount > 0) payments.push({ method: "cash", amount: cashAmount });
    if (cardAmount > 0) payments.push({ method: "card", amount: cardAmount, transactionReference: "SPLIT_CARD" });
    if (upiAmount > 0) payments.push({ method: "upi", amount: upiAmount, transactionReference: "SPLIT_UPI" });

    onSave(payments);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="split-payment-title">
      <div className="w-full max-w-md bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-zinc-200 dark:border-zinc-700 overflow-hidden font-sans">
        <div className="px-6 py-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
          <h2 id="split-payment-title" className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Split Payment Allocation</h2>
          <button onClick={onCancel} className="p-1 rounded-lg hover:bg-zinc-100" aria-label="Close">✕</button>
        </div>

        <div className="px-6 py-5 space-y-4 text-sm">
          <div className="flex justify-between font-bold text-zinc-700 dark:text-zinc-300">
            <span>Total Due:</span>
            <span>₹{totalDue.toLocaleString()}</span>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-xs text-zinc-500 mb-1 block">Cash Amount (₹)</label>
              <input
                type="number"
                value={cashAmount}
                onChange={(e) => setCashAmount(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-500 mb-1 block">Card Amount (₹)</label>
              <input
                type="number"
                value={cardAmount}
                onChange={(e) => setCardAmount(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-500 mb-1 block">UPI Amount (₹)</label>
              <input
                type="number"
                value={upiAmount}
                onChange={(e) => setUpiAmount(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex justify-between font-semibold">
            <span className="text-zinc-500">Remaining to Allocate:</span>
            <span className={remaining > 0 ? "text-amber-600" : "text-emerald-600"}>
              ₹{remaining.toLocaleString()}
            </span>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-zinc-100 dark:border-zinc-800 flex justify-end gap-2">
          <button onClick={onCancel} className="px-4 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-350">
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={totalAllocated !== totalDue}
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-indigo-650 text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            Confirm Splits
          </button>
        </div>
      </div>
    </div>
  );
}
