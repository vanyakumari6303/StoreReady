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
  icon = <FolderOpen className="w-8 h-8 mx-auto text-[#9CAC54]" />,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="text-center py-16 px-4 border border-dashed rounded-2xl border-[#E4E8E3] bg-[#F7F9F7]">
      <div className="mb-3 flex justify-center">{icon}</div>
      <h3 className="text-sm font-black text-[#1E1E1E] uppercase tracking-wider">
        {title}
      </h3>
      <p className="text-xs text-[#5F6368] font-semibold mt-1 max-w-sm mx-auto leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
