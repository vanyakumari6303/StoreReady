"use client";

import React from "react";

interface Props {
  activeSegment: string;
  onChange: (segment: string) => void;
}

export default function CustomerFilters({ activeSegment, onChange }: Props) {
  const segments = [
    { code: "all", label: "All Members" },
    { code: "vip", label: "VIP" },
    { code: "high_value", label: "High Value" },
    { code: "dormant", label: "Dormant" },
    { code: "new", label: "New Customer" },
  ];

  return (
    <div className="flex flex-wrap gap-2 font-sans text-xs">
      {segments.map((seg) => (
        <button
          key={seg.code}
          onClick={() => onChange(seg.code)}
          className={`px-3 py-1.5 rounded-lg border font-semibold transition-all ${
            activeSegment === seg.code
              ? "border-indigo-650 bg-indigo-50/50 dark:bg-indigo-900/30 text-indigo-650 dark:text-indigo-400"
              : "border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-850/20 text-zinc-500"
          }`}
        >
          {seg.label}
        </button>
      ))}
    </div>
  );
}
export { CustomerFilters as FiltersPanel };
