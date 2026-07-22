"use client";

import React from "react";
import { FolderOpen } from "lucide-react";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export default function EmptyState({
  icon = <FolderOpen className="w-8 h-8 mx-auto text-zinc-300 dark:text-zinc-700" />,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="text-center py-16 px-4 border border-dashed rounded-2xl border-zinc-200 dark:border-zinc-800 bg-zinc-50/20 dark:bg-zinc-950/5">
      <div className="mb-3 flex justify-center">{icon}</div>
      <h3 className="text-sm font-black text-zinc-900 dark:text-white uppercase tracking-wider">
        {title}
      </h3>
      <p className="text-xs text-zinc-400 dark:text-zinc-500 font-semibold mt-1 max-w-sm mx-auto">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
