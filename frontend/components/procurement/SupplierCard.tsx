"use client";

import React from "react";
import type { EnterpriseSupplier } from "@/lib/procurement/types";
import ProcurementStatusBadge from "./ProcurementStatusBadge";
import { PAYMENT_TERMS_LABELS } from "@/lib/procurement/engine/constants";

interface Props {
  supplier: EnterpriseSupplier;
  onClose: () => void;
}

export default function SupplierCard({ supplier, onClose }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-zinc-200 dark:border-zinc-700 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">{supplier.name}</h2>
            <p className="text-xs text-zinc-400">{supplier.category || "Uncategorized"}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            aria-label="Close"
          >
            <svg className="w-5 h-5 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-4 max-h-[70vh] overflow-y-auto">
          {/* Status & Rating */}
          <div className="flex items-center gap-3">
            <ProcurementStatusBadge status={supplier.status} type="supplier" />
            {supplier.isPreferred && (
              <span className="text-[10px] px-1.5 py-0.5 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 rounded-full font-medium">★ Preferred</span>
            )}
            <div className="flex items-center gap-0.5 ml-auto">
              {Array.from({ length: 5 }).map((_, i) => (
                <span key={i} className={`text-sm ${i < supplier.rating ? "text-amber-400" : "text-zinc-300 dark:text-zinc-600"}`}>★</span>
              ))}
            </div>
          </div>

          {/* Contact */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <div className="text-xs text-zinc-400 mb-0.5">Contact Name</div>
              <div className="text-zinc-700 dark:text-zinc-200">{supplier.contactName || "—"}</div>
            </div>
            <div>
              <div className="text-xs text-zinc-400 mb-0.5">Email</div>
              <div className="text-zinc-700 dark:text-zinc-200">{supplier.contactEmail || "—"}</div>
            </div>
            <div>
              <div className="text-xs text-zinc-400 mb-0.5">Phone</div>
              <div className="text-zinc-700 dark:text-zinc-200">{supplier.phone || "—"}</div>
            </div>
            <div>
              <div className="text-xs text-zinc-400 mb-0.5">Lead Time</div>
              <div className="text-zinc-700 dark:text-zinc-200">{supplier.leadTimeDays} days</div>
            </div>
          </div>

          {/* Financial */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <div className="text-xs text-zinc-400 mb-0.5">Payment Terms</div>
              <div className="text-zinc-700 dark:text-zinc-200">{PAYMENT_TERMS_LABELS[supplier.paymentTerms]}</div>
            </div>
            <div>
              <div className="text-xs text-zinc-400 mb-0.5">Credit Limit</div>
              <div className="text-zinc-700 dark:text-zinc-200">₹{supplier.creditLimit.toLocaleString("en-IN")}</div>
            </div>
            <div>
              <div className="text-xs text-zinc-400 mb-0.5">GST Number</div>
              <div className="text-zinc-700 dark:text-zinc-200 font-mono text-xs">{supplier.gstNumber || "—"}</div>
            </div>
            <div>
              <div className="text-xs text-zinc-400 mb-0.5">PAN</div>
              <div className="text-zinc-700 dark:text-zinc-200 font-mono text-xs">{supplier.panNumber || "—"}</div>
            </div>
          </div>

          {/* Address */}
          <div>
            <div className="text-xs text-zinc-400 mb-0.5">Address</div>
            <div className="text-sm text-zinc-700 dark:text-zinc-200">
              {supplier.address.street && `${supplier.address.street}, `}
              {supplier.address.city && `${supplier.address.city}, `}
              {supplier.address.state && `${supplier.address.state} `}
              {supplier.address.zip}
              {!supplier.address.street && !supplier.address.city && "—"}
            </div>
          </div>

          {/* Tags */}
          {supplier.tags.length > 0 && (
            <div>
              <div className="text-xs text-zinc-400 mb-1">Tags</div>
              <div className="flex flex-wrap gap-1.5">
                {supplier.tags.map((tag) => (
                  <span key={tag} className="px-2 py-0.5 text-xs rounded-full bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Notes */}
          {supplier.notes && (
            <div>
              <div className="text-xs text-zinc-400 mb-0.5">Notes</div>
              <div className="text-sm text-zinc-600 dark:text-zinc-300 italic">{supplier.notes}</div>
            </div>
          )}

          {/* Metadata */}
          <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 text-xs text-zinc-400 flex justify-between">
            <span>Version {supplier.version}</span>
            <span>Created {new Date(supplier.createdAt).toLocaleDateString()}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
