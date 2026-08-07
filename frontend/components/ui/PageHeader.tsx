"use client";

import React from "react";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export default function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-[#E4E8E3] pb-5">
      <div className="space-y-1">
        <h2 className="text-2xl md:text-3xl font-black tracking-tight text-[#1E1E1E]">
          {title}
        </h2>
        {subtitle && (
          <p className="text-xs font-semibold text-[#5F6368]">
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
