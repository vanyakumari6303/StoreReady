"use client";

import React, { useState } from "react";

interface Props {
  onScan: (barcode: string) => void;
}

export default function BarcodeScanner({ onScan }: Props) {
  const [barcode, setBarcode] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!barcode.trim()) return;
    onScan(barcode.trim());
    setBarcode("");
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <input
        type="text"
        placeholder="Scan barcode or enter SKU manually..."
        value={barcode}
        onChange={(e) => setBarcode(e.target.value)}
        className="flex-1 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
      />
      <button
        type="submit"
        className="px-4 py-2 bg-zinc-900 text-white dark:bg-zinc-800 rounded-lg text-sm font-semibold hover:bg-zinc-800 transition-all"
      >
        Simulate Scan
      </button>
    </form>
  );
}
