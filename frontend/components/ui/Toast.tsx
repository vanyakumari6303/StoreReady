"use client";

import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, AlertTriangle, X } from "lucide-react";

export type ToastType = "success" | "error" | "warning";

interface ToastMessage {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  toast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const toast = useCallback((message: string, type: ToastType = "success") => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);

    // Remove toast after 3.5 seconds
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      {mounted &&
        createPortal(
          <div className="fixed bottom-5 right-5 z-[9999] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
            {toasts.map((t) => {
              let icon = <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
              let borderStyle = "border-emerald-100 dark:border-emerald-950/30";
              let bgStyle = "bg-emerald-50/90 dark:bg-emerald-950/20";
              
              if (t.type === "error") {
                icon = <AlertTriangle className="w-4 h-4 text-rose-500" />;
                borderStyle = "border-rose-100 dark:border-rose-950/30";
                bgStyle = "bg-rose-50/90 dark:bg-rose-950/20";
              } else if (t.type === "warning") {
                icon = <AlertTriangle className="w-4 h-4 text-amber-500" />;
                borderStyle = "border-amber-100 dark:border-amber-950/30";
                bgStyle = "bg-amber-50/90 dark:bg-amber-950/20";
              }

              return (
                <div
                  key={t.id}
                  className={`pointer-events-auto flex items-start gap-3 p-4 rounded-2xl border shadow-xl backdrop-blur-md transition-all duration-300 animate-in slide-in-from-bottom-5 fade-in ${borderStyle} ${bgStyle}`}
                >
                  <span className="mt-0.5 flex-shrink-0">{icon}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 leading-normal">
                      {t.message}
                    </p>
                  </div>
                  <button
                    onClick={() => removeToast(t.id)}
                    className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 text-zinc-400 hover:text-zinc-650 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>,
          document.body
        )}
    </ToastContext.Provider>
  );
}
