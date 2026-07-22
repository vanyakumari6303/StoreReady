"use client";

import React, { useRef } from "react";
import type { ReceiptData } from "@/lib/pos/types";
import { receiptLayoutRegistry } from "@/lib/pos/engine/receipt";

interface Props {
  receipt: ReceiptData;
  onClose: () => void;
}

export default function ReceiptPreview({ receipt, onClose }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Formats text block using Thermal strategy by default
  const thermalFormatter = receiptLayoutRegistry.get("thermal");
  const formattedText = thermalFormatter.format(receipt);

  function handlePrint() {
    window.print();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="w-full max-w-sm bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-zinc-200 dark:border-zinc-700 overflow-hidden font-sans">
        <div className="px-5 py-3.5 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
          <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Print Receipt Preview</h2>
          <button onClick={onClose} className="p-1 rounded hover:bg-zinc-100">✕</button>
        </div>

        <div className="p-5 overflow-y-auto max-h-[60vh] bg-zinc-50 dark:bg-zinc-850/20 font-mono text-[10px] text-zinc-850 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap">
          {formattedText}
        </div>

        <div className="px-5 py-3.5 border-t border-zinc-100 dark:border-zinc-800 flex justify-end gap-2">
          <button onClick={onClose} className="px-3 py-1.5 text-xs rounded-lg border border-zinc-250 dark:border-zinc-700">
            Done
          </button>
          <button
            onClick={handlePrint}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 flex items-center gap-1"
          >
            🖨️ Print (Ctrl+P)
          </button>
        </div>
      </div>
    </div>
  );
}
