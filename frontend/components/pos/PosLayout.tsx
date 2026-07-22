"use client";

import React from "react";

interface Props {
  children: React.ReactNode;
}

export default function PosLayout({ children }: Props) {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex flex-col font-sans">
      {/* Header Info */}
      <header className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 px-6 py-4 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <span className="text-xl">🏪</span>
          <span className="font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight text-base">StoreReady POS Terminal</span>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 font-semibold uppercase tracking-wider">
            Online Session
          </span>
        </div>
        <div className="flex items-center gap-6 text-xs text-zinc-400">
          <div>Register: <strong className="text-zinc-650 dark:text-zinc-300">TERM-01</strong></div>
          <div>Operator: <strong className="text-zinc-650 dark:text-zinc-300">Cashier #01</strong></div>
        </div>
      </header>

      {/* Main Grid Area */}
      <main className="flex-1 flex overflow-hidden">
        {children}
      </main>

      {/* Shortcuts footer */}
      <footer className="bg-zinc-100 dark:bg-zinc-900 border-t border-zinc-200 dark:border-zinc-800 px-6 py-2.5 flex justify-center gap-6 text-[10px] font-bold text-zinc-400 select-none uppercase tracking-widest">
        <span>F2 Search</span>
        <span>F4 Customer</span>
        <span>F6 Payment</span>
        <span>F9 Checkout</span>
        <span>ESC Cancel</span>
        <span>Ctrl+P Print</span>
      </footer>
    </div>
  );
}
