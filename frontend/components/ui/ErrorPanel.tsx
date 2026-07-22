"use client";

import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

interface ErrorPanelProps {
  message: string;
  onRetry?: () => void;
}

export default function ErrorPanel({ message, onRetry }: ErrorPanelProps) {
  return (
    <div
      className="p-5 rounded-2xl border flex flex-col items-center justify-center text-center space-y-3.5 shadow-sm max-w-lg mx-auto my-6"
      style={{
        backgroundColor: "var(--sr-surface)",
        borderColor: "var(--sr-error-soft)",
      }}
    >
      <div className="p-2 rounded-xl bg-red-50 dark:bg-red-950/20 text-rose-500">
        <AlertTriangle className="w-6 h-6" />
      </div>
      <div>
        <h4 className="text-xs font-black text-rose-600 dark:text-rose-400 uppercase tracking-wider">
          System Query Exception
        </h4>
        <p className="text-xs text-zinc-500 font-semibold mt-1">
          {message}
        </p>
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-bold transition-all hover:bg-zinc-50 dark:hover:bg-zinc-850"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Re-sync Pipeline
        </button>
      )}
    </div>
  );
}
