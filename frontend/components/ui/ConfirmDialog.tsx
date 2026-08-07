"use client";

import React, { useEffect } from "react";
import { AlertCircle, X } from "lucide-react";

interface ConfirmDialogProps {
  isOpen?: boolean;
  open?: boolean;
  title: string;
  message: string;
  confirmText?: string;
  confirmLabel?: string;
  cancelText?: string;
  cancelLabel?: string;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
  isDanger?: boolean;
  isLoading?: boolean;
}

export default function ConfirmDialog({
  isOpen,
  open,
  title,
  message,
  confirmText,
  confirmLabel,
  cancelText,
  cancelLabel,
  onConfirm,
  onCancel,
  isDanger = false,
  isLoading = false,
}: ConfirmDialogProps) {
  const visible = isOpen ?? open ?? false;
  const finalConfirmText = confirmText ?? confirmLabel ?? "Confirm";
  const finalCancelText = cancelText ?? cancelLabel ?? "Cancel";

  useEffect(() => {
    if (!visible) return;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [visible, onCancel]);

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <div
        className="w-full max-w-sm p-6 rounded-2xl shadow-2xl space-y-4 border animate-in zoom-in-95 duration-150"
        style={{
          backgroundColor: "var(--sr-surface)",
          borderColor: "var(--sr-border)",
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
      >
        <div className="flex items-start gap-3">
          <div
            className={`p-2 rounded-xl flex-shrink-0 ${
              isDanger
                ? "bg-rose-50 dark:bg-rose-950/20 text-rose-500"
                : "bg-[#EBFBF6] text-[#345C32] border border-[#A7F0DD]"
            }`}
          >
            <AlertCircle className="w-5 h-5" />
          </div>
          <div className="flex-1 space-y-1">
            <h3
              id="confirm-dialog-title"
              className="text-sm font-extrabold text-zinc-900 dark:text-white"
            >
              {title}
            </h3>
            <p className="text-xs text-zinc-500 font-semibold leading-relaxed">
              {message}
            </p>
          </div>
          <button
            onClick={onCancel}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-500"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            onClick={onCancel}
            disabled={isLoading}
            className="px-3.5 py-2 rounded-xl text-xs font-bold border border-zinc-200 dark:border-zinc-800 text-zinc-650 dark:text-zinc-350 hover:bg-zinc-50 dark:hover:bg-zinc-850 transition-all disabled:opacity-50"
          >
            {finalCancelText}
          </button>
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className={`px-3.5 py-2 rounded-xl text-xs font-black text-white shadow-sm transition-all disabled:opacity-50 cursor-pointer ${
              isDanger
                ? "bg-rose-600 hover:bg-rose-700"
                : "bg-[#345C32] hover:bg-[#284926]"
            }`}
          >
            {isLoading ? "Processing..." : finalConfirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
