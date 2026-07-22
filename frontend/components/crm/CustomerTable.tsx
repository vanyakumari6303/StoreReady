"use client";

import React, { useState } from "react";
import { Customer } from "@/types/api";
import SegmentBadge from "./SegmentBadge";

interface Props {
  customers: Customer[];
  onSelect: (customer: Customer) => void;
}

export default function CustomerTable({ customers, onSelect }: Props) {
  const [searchTerm, setSearchTerm] = useState("");

  const filtered = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.phone || "").includes(searchTerm)
  );

  return (
    <div className="space-y-4 font-sans">
      <div className="relative">
        <input
          type="text"
          placeholder="Filter customer accounts by name or phone..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full px-4 py-2.5 pl-10 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm focus:outline-none"
        />
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-zinc-400">🔍</span>
      </div>

      <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-zinc-50 dark:bg-zinc-900/60 text-zinc-500 text-xs uppercase tracking-wider text-left border-b border-zinc-200 dark:border-zinc-800">
              <th className="px-4 py-3">Member</th>
              <th className="px-4 py-3">Contact</th>
              <th className="px-4 py-3 text-center">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-12 text-center text-zinc-400">
                  No customers found matching search filters.
                </td>
              </tr>
            ) : (
              filtered.map((c) => (
                <tr key={c.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-850/30">
                  <td className="px-4 py-3 font-semibold text-zinc-900 dark:text-zinc-50">
                    {c.name}
                  </td>
                  <td className="px-4 py-3 text-zinc-600 dark:text-zinc-350">
                    <div>{c.email || "—"}</div>
                    <div className="text-xs text-zinc-400">{c.phone || "—"}</div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <SegmentBadge segment={c.is_active ? "Active Member" : "Inactive"} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => onSelect(c)}
                      className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-indigo-650 dark:text-indigo-400 hover:bg-indigo-100"
                    >
                      360 Profile
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
