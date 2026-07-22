"use client";

import React, { useState } from "react";
import { Search, Plus, CheckCircle2, ShieldAlert, Phone, Mail, Building } from "lucide-react";

export default function SuppliersPage() {
  const [searchTerm, setSearchTerm] = useState("");

  const mockSuppliers = [
    { id: "1", name: "Global Electronics Ltd", contact: "Alice Vance", email: "supplies@global-elec.com", phone: "+1 (555) 018-4903", itemsCount: 45, verified: true },
    { id: "2", name: "Modern Woodcrafts Inc", contact: "Dave Miller", email: "dave@woodcrafts.com", phone: "+1 (555) 014-3829", itemsCount: 12, verified: true },
    { id: "3", name: "Eco Hydration Supplies", contact: "Sally Greenhouse", email: "info@ecohydration.com", phone: "+1 (555) 012-9900", itemsCount: 3, verified: false },
    { id: "4", name: "Apex Smartwatches Co", contact: "John Apex", email: "john@apexwatch.com", phone: "+1 (555) 019-0012", itemsCount: 8, verified: true },
  ];

  const filteredSuppliers = mockSuppliers.filter((supplier) =>
    supplier.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    supplier.contact.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
            Suppliers Directory
          </h2>
          <p className="text-zinc-500 dark:text-zinc-400 font-medium">
            Monitor vendor relationships, check verification badges, and check supplier catalogs.
          </p>
        </div>
        <button className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-lg shadow-indigo-600/10 transition-colors">
          <Plus className="w-4 h-4" /> Add Vendor
        </button>
      </div>

      {/* Control Actions Bar */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center p-4 rounded-xl border border-zinc-200 dark:border-zinc-900 bg-white dark:bg-zinc-900">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 dark:text-zinc-500" />
          <input
            type="text"
            placeholder="Search suppliers..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:focus:ring-indigo-500/20 text-sm"
          />
        </div>
      </div>

      {/* Suppliers Table Card */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-900 bg-white dark:bg-zinc-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/20 text-zinc-500 dark:text-zinc-400 text-xs font-semibold uppercase tracking-wider">
                <th className="py-3 px-6">Company</th>
                <th className="py-3 px-6">Primary Contact</th>
                <th className="py-3 px-6">Email / Phone</th>
                <th className="py-3 px-6">Catalog Size</th>
                <th className="py-3 px-6">Verification</th>
                <th className="py-3 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 text-sm font-medium text-zinc-900 dark:text-zinc-100">
              {filteredSuppliers.length > 0 ? (
                filteredSuppliers.map((supplier) => (
                  <tr key={supplier.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-850/30 transition-colors">
                    <td className="py-4 px-6 font-semibold">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-850 text-zinc-600 dark:text-zinc-400">
                          <Building className="w-5 h-5" />
                        </div>
                        <span>{supplier.name}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6">{supplier.contact}</td>
                    <td className="py-4 px-6">
                      <div className="flex flex-col space-y-0.5 text-zinc-600 dark:text-zinc-400">
                        <div className="flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-zinc-400" />
                          <span className="text-xs">{supplier.email}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-zinc-400" />
                          <span className="text-xs">{supplier.phone}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6 font-semibold">{supplier.itemsCount} products</td>
                    <td className="py-4 px-6">
                      {supplier.verified ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400">
                          <ShieldAlert className="w-3.5 h-3.5" /> Pending Review
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <button className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800">
                        Manage Catalog
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-zinc-500 dark:text-zinc-400">
                    No suppliers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
