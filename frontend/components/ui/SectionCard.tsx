"use client";

import React from "react";

interface SectionCardProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export default function SectionCard({
  title,
  subtitle,
  icon,
  actions,
  children,
  className = "",
}: SectionCardProps) {
  return (
    <div
      className={`p-5 rounded-2xl border space-y-4 shadow-sm ${className}`}
      style={{
        backgroundColor: "var(--sr-surface)",
        borderColor: "var(--sr-border-subtle)",
      }}
    >
      <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800/80 pb-2.5">
        <div className="flex items-center gap-2">
          {icon && <span className="flex-shrink-0 text-zinc-500">{icon}</span>}
          <div>
            <h4 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-wider">
              {title}
            </h4>
            {subtitle && (
              <p className="text-[10px] text-zinc-400 dark:text-zinc-500 font-semibold mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {actions && <div className="flex items-center gap-1.5">{actions}</div>}
      </div>
      <div>{children}</div>
    </div>
  );
}
