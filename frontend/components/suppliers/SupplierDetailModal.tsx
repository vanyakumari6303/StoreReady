"use client";

import React from "react";
import { X, Mail, Phone, Calendar, ShieldCheck, ShieldAlert, Tag, Building } from "lucide-react";
import { Supplier } from "@/types/api";

interface SupplierDetailModalProps {
  supplier: Supplier | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function SupplierDetailModal({
  supplier,
  isOpen,
  onClose,
}: SupplierDetailModalProps) {
  if (!isOpen || !supplier) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-sm transition-all duration-300">
      <div className="relative w-full max-w-md p-6 md:p-8 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl animate-in fade-in zoom-in duration-200 space-y-6">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-zinc-150 dark:border-zinc-800">
          <h3 className="text-xl font-bold text-zinc-900 dark:text-white">
            Supplier Profile
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-650 dark:hover:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Profile Card Body */}
        <div className="space-y-5">
          {/* Avatar and Name */}
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 font-black flex items-center justify-center text-xl shadow-sm">
              {supplier.name.charAt(0)}
            </div>
            <div>
              <h4 className="text-lg font-bold text-zinc-900 dark:text-white">{supplier.name}</h4>
              <span className={`inline-flex items-center gap-1 mt-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                supplier.is_verified
                  ? "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400"
                  : "bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400"
              }`}>
                {supplier.is_verified ? (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5" /> Verified Vendor
                  </>
                ) : (
                  <>
                    <ShieldAlert className="w-3.5 h-3.5" /> Pending Review
                  </>
                )}
              </span>
            </div>
          </div>

          {/* Details list */}
          <div className="space-y-3.5 pt-4 border-t border-zinc-100 dark:border-zinc-800 text-sm">
            <div className="flex items-start gap-3">
              <Tag className="w-5 h-5 text-zinc-400 flex-shrink-0 mt-0.5" />
              <div>
                <span className="text-zinc-450 dark:text-zinc-550 block text-xs font-semibold uppercase tracking-wider">Category</span>
                <span className="text-zinc-900 dark:text-zinc-100 font-medium">{supplier.category || "General / Uncategorized"}</span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-zinc-400 flex-shrink-0 mt-0.5" />
              <div>
                <span className="text-zinc-450 dark:text-zinc-550 block text-xs font-semibold uppercase tracking-wider">Email Address</span>
                <span className="text-zinc-900 dark:text-zinc-100 font-medium break-all">{supplier.contact_email || "No email listed"}</span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-zinc-400 flex-shrink-0 mt-0.5" />
              <div>
                <span className="text-zinc-450 dark:text-zinc-550 block text-xs font-semibold uppercase tracking-wider">Phone Number</span>
                <span className="text-zinc-900 dark:text-zinc-100 font-medium">{supplier.phone || "No phone listed"}</span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Calendar className="w-5 h-5 text-zinc-400 flex-shrink-0 mt-0.5" />
              <div>
                <span className="text-zinc-450 dark:text-zinc-550 block text-xs font-semibold uppercase tracking-wider">Registered Since</span>
                <span className="text-zinc-900 dark:text-zinc-100 font-medium">
                  {new Date(supplier.created_at).toLocaleString(undefined, { dateStyle: "long", timeStyle: "short" })}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end pt-4 border-t border-zinc-150 dark:border-zinc-800">
          <button
            onClick={onClose}
            className="px-4 py-2.5 bg-zinc-900 hover:bg-zinc-850 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 rounded-xl text-sm font-semibold transition-colors"
          >
            Close Profile
          </button>
        </div>
      </div>
    </div>
  );
}
