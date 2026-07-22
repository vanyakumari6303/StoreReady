"use client";

import React from "react";
import type { ApprovalEntry } from "@/lib/procurement/types";

interface Props {
  approvalHistory: ApprovalEntry[];
  requiredRoles: string[];
  pendingRoles: string[];
}

export default function ApprovalTimeline({ approvalHistory, requiredRoles, pendingRoles }: Props) {
  return (
    <div className="space-y-1">
      <h4 className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-3">
        Approval Chain
      </h4>
      <div className="relative">
        {/* Vertical line */}
        <div className="absolute left-3.5 top-2 bottom-2 w-0.5 bg-zinc-200 dark:bg-zinc-700" />

        {requiredRoles.map((role, idx) => {
          const entry = approvalHistory.find((e) => e.role === role);
          const isPending = pendingRoles.includes(role);
          const isApproved = entry?.status === "approved";
          const isRejected = entry?.status === "rejected";

          return (
            <div key={role} className="relative flex items-start gap-3 pb-4 last:pb-0">
              {/* Node */}
              <div
                className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 ${
                  isApproved
                    ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600"
                    : isRejected
                    ? "border-red-500 bg-red-50 dark:bg-red-900/30 text-red-600"
                    : isPending
                    ? "border-amber-400 bg-amber-50 dark:bg-amber-900/20 text-amber-600"
                    : "border-zinc-300 dark:border-zinc-600 bg-zinc-50 dark:bg-zinc-800 text-zinc-400"
                }`}
              >
                {isApproved ? "✓" : isRejected ? "✕" : idx + 1}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0 pt-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">{role}</span>
                  {isApproved && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 font-medium">
                      Approved
                    </span>
                  )}
                  {isRejected && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 font-medium">
                      Rejected
                    </span>
                  )}
                  {isPending && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 font-medium animate-pulse">
                      Awaiting
                    </span>
                  )}
                </div>
                {entry && (
                  <div className="mt-0.5">
                    <div className="text-xs text-zinc-500">
                      {entry.approverName} • {new Date(entry.timestamp).toLocaleString()}
                    </div>
                    {entry.comment && (
                      <div className="text-xs text-zinc-400 italic mt-0.5">&ldquo;{entry.comment}&rdquo;</div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
