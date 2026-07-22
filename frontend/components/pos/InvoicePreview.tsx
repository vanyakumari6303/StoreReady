"use client";

import React from "react";
import type { InvoiceData } from "@/lib/pos/types";
import { invoiceFormatterRegistry } from "@/lib/pos/engine/invoice";

interface Props {
  invoice: InvoiceData;
  onClose: () => void;
}

export default function InvoicePreview({ invoice, onClose }: Props) {
  const formatter = invoiceFormatterRegistry.get("standard");
  const text = formatter.format(invoice);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-zinc-200 dark:border-zinc-700 overflow-hidden font-sans">
        <div className="px-5 py-3.5 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
          <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Standard Tax Invoice</h2>
          <button onClick={onClose} className="p-1 rounded hover:bg-zinc-100">✕</button>
        </div>

        <div className="p-5 overflow-y-auto max-h-[60vh] bg-zinc-50 dark:bg-zinc-850/20 font-mono text-[10px] text-zinc-850 dark:text-zinc-300 whitespace-pre">
          {text}
        </div>

        <div className="px-5 py-3.5 border-t border-zinc-100 dark:border-zinc-800 flex justify-end">
          <button onClick={onClose} className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-zinc-900 text-white dark:bg-zinc-800">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
