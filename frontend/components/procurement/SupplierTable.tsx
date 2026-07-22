"use client";

import React, { useState } from "react";
import type { EnterpriseSupplier } from "@/lib/procurement/types";
import ProcurementStatusBadge from "./ProcurementStatusBadge";
import { PAYMENT_TERMS_LABELS } from "@/lib/procurement/engine/constants";

interface Props {
  suppliers: EnterpriseSupplier[];
  onView: (supplier: EnterpriseSupplier) => void;
  onEdit: (supplier: EnterpriseSupplier) => void;
  onArchive: (supplier: EnterpriseSupplier) => void;
}

export default function SupplierTable({ suppliers, onView, onEdit, onArchive }: Props) {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortField, setSortField] = useState<"name" | "rating" | "createdAt">("name");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const filtered = suppliers.filter(
    (s) =>
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (s.contactEmail || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (s.category || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.tags.some((t) => t.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const sorted = [...filtered].sort((a, b) => {
    const dir = sortDirection === "asc" ? 1 : -1;
    if (sortField === "name") return a.name.localeCompare(b.name) * dir;
    if (sortField === "rating") return (a.rating - b.rating) * dir;
    return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * dir;
  });

  const handleSort = (field: typeof sortField) => {
    if (sortField === field) {
      setSortDirection((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="relative">
        <input
          type="text"
          placeholder="Search suppliers by name, email, category, or tags..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full px-4 py-2.5 pl-10 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
        />
        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-zinc-50 dark:bg-zinc-900/60 text-zinc-500 dark:text-zinc-400 text-xs uppercase tracking-wider">
              <th className="px-4 py-3 text-left cursor-pointer select-none" onClick={() => handleSort("name")}>
                Supplier {sortField === "name" ? (sortDirection === "asc" ? "↑" : "↓") : ""}
              </th>
              <th className="px-4 py-3 text-left">Contact</th>
              <th className="px-4 py-3 text-left">Terms</th>
              <th className="px-4 py-3 text-center cursor-pointer select-none" onClick={() => handleSort("rating")}>
                Rating {sortField === "rating" ? (sortDirection === "asc" ? "↑" : "↓") : ""}
              </th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {sorted.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-zinc-400">
                  No suppliers found.
                </td>
              </tr>
            ) : (
              sorted.map((supplier) => (
                <tr
                  key={supplier.id}
                  className="hover:bg-zinc-50/50 dark:hover:bg-zinc-850/30 transition-colors"
                >
                  <td className="px-4 py-3">
                    <div>
                      <span className="font-semibold text-zinc-900 dark:text-zinc-50">{supplier.name}</span>
                      {supplier.isPreferred && (
                        <span className="ml-2 text-[10px] px-1.5 py-0.5 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 rounded-full font-medium">
                          ★ Preferred
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-zinc-400 mt-0.5">{supplier.category || "Uncategorized"}</div>
                  </td>
                  <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300">
                    <div className="text-xs">{supplier.contactEmail}</div>
                    <div className="text-xs text-zinc-400">{supplier.phone}</div>
                  </td>
                  <td className="px-4 py-3 text-xs text-zinc-500">
                    {PAYMENT_TERMS_LABELS[supplier.paymentTerms]}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <span
                          key={i}
                          className={`text-sm ${i < supplier.rating ? "text-amber-400" : "text-zinc-300 dark:text-zinc-600"}`}
                        >
                          ★
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <ProcurementStatusBadge status={supplier.status} type="supplier" />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => onView(supplier)}
                        className="px-2 py-1 text-xs rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors"
                      >
                        View
                      </button>
                      <button
                        onClick={() => onEdit(supplier)}
                        className="px-2 py-1 text-xs rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => onArchive(supplier)}
                        className="px-2 py-1 text-xs rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors"
                      >
                        Archive
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="text-xs text-zinc-400 text-right">
        Showing {sorted.length} of {suppliers.length} suppliers
      </div>
    </div>
  );
}
