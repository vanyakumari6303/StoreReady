"use client";

import React from "react";
import { PromotionStatus } from "@/lib/promotions/types";

interface Props {
  status: PromotionStatus;
}

export default function PromotionStatusBadge({ status }: Props) {
  const getStyles = () => {
    switch (status) {
      case "running":
        return {
          bg: "bg-emerald-50 dark:bg-emerald-950/20",
          text: "text-emerald-700 dark:text-emerald-450",
          border: "border-emerald-100 dark:border-emerald-900/30",
          label: "Running",
        };
      case "scheduled":
        return {
          bg: "bg-blue-50 dark:bg-blue-950/20",
          text: "text-blue-700 dark:text-blue-450",
          border: "border-blue-100 dark:border-blue-900/30",
          label: "Scheduled",
        };
      case "paused":
        return {
          bg: "bg-amber-50 dark:bg-amber-950/20",
          text: "text-amber-700 dark:text-amber-450",
          border: "border-amber-100 dark:border-amber-900/30",
          label: "Paused",
        };
      case "expired":
        return {
          bg: "bg-zinc-50 dark:bg-zinc-950/20",
          text: "text-zinc-500 dark:text-zinc-400",
          border: "border-zinc-150 dark:border-zinc-800/30",
          label: "Expired",
        };
      case "draft":
        return {
          bg: "bg-purple-50 dark:bg-purple-950/20",
          text: "text-purple-700 dark:text-purple-450",
          border: "border-purple-100 dark:border-purple-900/30",
          label: "Draft",
        };
      case "archived":
        return {
          bg: "bg-rose-50 dark:bg-rose-950/20",
          text: "text-rose-700 dark:text-rose-400",
          border: "border-rose-100 dark:border-rose-900/30",
          label: "Archived",
        };
      default:
        return {
          bg: "bg-zinc-50",
          text: "text-zinc-650",
          border: "border-zinc-200",
          label: "Unknown",
        };
    }
  };

  const style = getStyles();

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border ${style.bg} ${style.text} ${style.border}`}
    >
      <span className="w-1 h-1 rounded-full bg-current animate-pulse" />
      {style.label}
    </span>
  );
}
