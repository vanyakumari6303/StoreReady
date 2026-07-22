"use client";

import React from "react";
import type { DashboardFilters } from "@/lib/reporting/types";

interface Props {
  filters: DashboardFilters;
  onChange: (filters: DashboardFilters) => void;
}

export default function FilterPanel({ filters, onChange }: Props) {
  function handleStoreChange(storeId: string) {
    onChange({ ...filters, storeId: storeId || undefined });
  }

  return (
    <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 font-sans text-xs flex gap-4 items-center">
      <span className="text-zinc-400 font-bold uppercase tracking-wider">Store Filter:</span>
      <select
        value={filters.storeId || ""}
        onChange={(e) => handleStoreChange(e.target.value)}
        className="px-3 py-1.5 border border-zinc-200 rounded-lg"
      >
        <option value="">All Retail Outlets</option>
        <option value="store_01">Main Street Branch</option>
        <option value="store_02">City Square Outlet</option>
      </select>
    </div>
  );
}
export { FilterPanel as ScopeFilterBar };
