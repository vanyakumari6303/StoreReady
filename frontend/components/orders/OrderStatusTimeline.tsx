"use client";

import React from "react";
import { Check, AlertTriangle, ShieldAlert } from "lucide-react";

interface Props {
  status: string;
}

export default function OrderStatusTimeline({ status }: Props) {
  const normalized = status.toLowerCase();

  // Terminal states check
  const isCancelled = normalized === "cancelled";
  const isRefunded = normalized === "refunded";

  const steps = [
    { label: "Pending", match: ["pending", "pending_payment"] },
    { label: "Confirmed", match: ["processing"] },
    { label: "Processing", match: ["processing"] },
    { label: "Packed", match: ["packed"] },
    { label: "Shipped", match: ["shipped"] },
    { label: "Delivered", match: ["delivered", "completed"] },
  ];

  // Helper to determine step visual state
  // returns "completed" | "current" | "future"
  const getStepState = (stepIndex: number): "completed" | "current" | "future" => {
    if (isCancelled || isRefunded) return "future";

    // 1. Pending (index 0)
    if (stepIndex === 0) {
      if (normalized === "pending" || normalized === "pending_payment") return "current";
      return "completed";
    }

    // 2. Confirmed & Processing (indices 1 & 2)
    if (stepIndex === 1 || stepIndex === 2) {
      if (normalized === "pending" || normalized === "pending_payment") return "future";
      if (normalized === "processing") return "current";
      return "completed";
    }

    // 3. Packed (index 3)
    if (stepIndex === 3) {
      if (normalized === "packed") return "current";
      if (["pending", "pending_payment", "processing"].includes(normalized)) return "future";
      return "completed";
    }

    // 4. Shipped (index 4)
    if (stepIndex === 4) {
      if (normalized === "shipped") return "current";
      if (["pending", "pending_payment", "processing", "packed"].includes(normalized)) return "future";
      return "completed";
    }

    // 5. Delivered (index 5)
    if (stepIndex === 5) {
      if (normalized === "delivered" || normalized === "completed") return "completed"; // Mark as green when done
      return "future";
    }

    return "future";
  };

  if (isCancelled) {
    return (
      <div className="p-4 border rounded-xl bg-rose-50/50 border-rose-200 dark:bg-rose-950/10 dark:border-rose-900/40 text-rose-800 dark:text-rose-450 flex items-center gap-2.5 text-xs font-bold leading-relaxed">
        <ShieldAlert className="w-5 h-5 flex-shrink-0" />
        <div>
          <p className="font-extrabold uppercase tracking-wider text-[10px]">Terminal Order State</p>
          <p className="mt-0.5">This transaction has been cancelled. Inventory quantities have been restored.</p>
        </div>
      </div>
    );
  }

  if (isRefunded) {
    return (
      <div className="p-4 border rounded-xl bg-amber-50/50 border-amber-200 dark:bg-amber-950/10 dark:border-amber-900/40 text-amber-800 dark:text-amber-455 flex items-center gap-2.5 text-xs font-bold leading-relaxed">
        <AlertTriangle className="w-5 h-5 flex-shrink-0" />
        <div>
          <p className="font-extrabold uppercase tracking-wider text-[10px]">Terminal Order State</p>
          <p className="mt-0.5">This transaction has been refunded. Prepaid funds have been returned to the buyer.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full py-4 overflow-x-auto">
      <div className="flex items-center justify-between min-w-[500px] px-2">
        {steps.map((step, idx) => {
          const state = getStepState(idx);
          
          let circleBg = "bg-zinc-100 dark:bg-zinc-800 text-zinc-400";
          let labelColor = "text-zinc-400";
          let circleBorder = "border-transparent";

          if (state === "completed") {
            circleBg = "bg-emerald-500 text-white";
            labelColor = "text-emerald-600 dark:text-emerald-400 font-extrabold";
          } else if (state === "current") {
            circleBg = "bg-indigo-600 text-white";
            labelColor = "text-indigo-600 dark:text-indigo-400 font-black";
            circleBorder = "border-4 border-indigo-100 dark:border-indigo-950";
          }

          return (
            <React.Fragment key={idx}>
              {/* Step circle & label */}
              <div className="flex flex-col items-center flex-1 relative">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${circleBg} ${circleBorder}`}
                  title={`${step.label} (${state})`}
                >
                  {state === "completed" ? (
                    <Check className="w-4 h-4 stroke-[3]" />
                  ) : (
                    <span>{idx + 1}</span>
                  )}
                </div>
                <span className={`text-[10px] uppercase font-bold mt-2 tracking-wider ${labelColor}`}>
                  {step.label}
                </span>
              </div>

              {/* Progress Line Connector */}
              {idx < steps.length - 1 && (
                <div className="h-0.5 flex-1 bg-zinc-150 dark:bg-zinc-800 relative mx-2">
                  <div
                    className={`absolute inset-y-0 left-0 transition-all duration-500 ${
                      state === "completed" ? "w-full bg-emerald-500" : "w-0"
                    }`}
                  />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
