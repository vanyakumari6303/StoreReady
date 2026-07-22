"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PageHeader, useToast, EmptyState, ConfirmDialog } from "@/components/ui";
import { LocalProcurementRepository } from "@/lib/procurement/procurement-repository";
import { validateSupplier } from "@/lib/procurement/engine/validators";
import { generateId } from "@/lib/procurement/engine/helpers";
import { ProcurementEngineConfig } from "@/lib/procurement/engine/config";
import type { EnterpriseSupplier } from "@/lib/procurement/types";
import SupplierTable from "@/components/procurement/SupplierTable";
import SupplierCard from "@/components/procurement/SupplierCard";

const repository = new LocalProcurementRepository();

function getDefaultSupplier(tenantId: string): EnterpriseSupplier {
  const now = new Date().toISOString();
  return {
    id: generateId(ProcurementEngineConfig.supplierIdPrefix),
    tenantId,
    name: "",
    category: "",
    contactName: "",
    contactEmail: "",
    phone: "",
    address: { street: "", city: "", state: "", zip: "" },
    gstNumber: "",
    panNumber: "",
    paymentTerms: ProcurementEngineConfig.supplier.defaultPaymentTerms,
    creditLimit: ProcurementEngineConfig.supplier.defaultCreditLimit,
    currency: ProcurementEngineConfig.defaultCurrency,
    bankDetails: { bankName: "", accountNumber: "", ifscCode: "" },
    rating: 3,
    isPreferred: false,
    leadTimeDays: ProcurementEngineConfig.supplier.defaultLeadTimeDays,
    status: "active",
    tags: [],
    createdAt: now,
    updatedAt: now,
    version: 1,
  };
}

// Supplier form for create/edit
const SupplierForm = ({ initial, onSave, onCancel }: { initial: EnterpriseSupplier; onSave: (s: EnterpriseSupplier) => void; onCancel: () => void }) => {
  const [form, setForm] = useState(initial);

  const update = (field: string, value: unknown) => setForm((prev) => ({ ...prev, [field]: value }));
  const updateAddress = (field: string, value: string) =>
    setForm((prev) => ({ ...prev, address: { ...prev.address, [field]: value } }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="w-full max-w-2xl bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-zinc-200 dark:border-zinc-700 overflow-hidden max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between sticky top-0 bg-white dark:bg-zinc-900 z-10">
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">{initial.version > 1 ? "Edit" : "New"} Supplier</h2>
          <button onClick={onCancel} className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800" aria-label="Close">
            <svg className="w-5 h-5 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div className="px-6 py-5 space-y-4">
          {/* Basic Info */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-zinc-500 mb-1 block">Supplier Name *</label>
              <input value={form.name} onChange={(e) => update("name", e.target.value)} className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-500 mb-1 block">Category</label>
              <input value={form.category || ""} onChange={(e) => update("category", e.target.value)} className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-500 mb-1 block">Contact Name</label>
              <input value={form.contactName} onChange={(e) => update("contactName", e.target.value)} className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-500 mb-1 block">Contact Email *</label>
              <input type="email" value={form.contactEmail} onChange={(e) => update("contactEmail", e.target.value)} className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-500 mb-1 block">Phone</label>
              <input value={form.phone} onChange={(e) => update("phone", e.target.value)} className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-500 mb-1 block">Lead Time (Days)</label>
              <input type="number" value={form.leadTimeDays} onChange={(e) => update("leadTimeDays", parseInt(e.target.value) || 0)} className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm" />
            </div>
          </div>

          {/* Financial */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-zinc-500 mb-1 block">GST Number</label>
              <input value={form.gstNumber} onChange={(e) => update("gstNumber", e.target.value)} className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm font-mono" />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-500 mb-1 block">PAN</label>
              <input value={form.panNumber} onChange={(e) => update("panNumber", e.target.value)} className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm font-mono" />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-500 mb-1 block">Payment Terms</label>
              <select value={form.paymentTerms} onChange={(e) => update("paymentTerms", e.target.value)} className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm">
                <option value="COD">Cash on Delivery</option>
                <option value="NET_15">Net 15 Days</option>
                <option value="NET_30">Net 30 Days</option>
                <option value="NET_60">Net 60 Days</option>
                <option value="NET_90">Net 90 Days</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-500 mb-1 block">Credit Limit (₹)</label>
              <input type="number" value={form.creditLimit} onChange={(e) => update("creditLimit", parseFloat(e.target.value) || 0)} className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm" />
            </div>
          </div>

          {/* Address */}
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="text-xs font-medium text-zinc-500 mb-1 block">Street Address</label>
              <input value={form.address.street} onChange={(e) => updateAddress("street", e.target.value)} className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-500 mb-1 block">City</label>
              <input value={form.address.city} onChange={(e) => updateAddress("city", e.target.value)} className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-500 mb-1 block">State</label>
              <input value={form.address.state} onChange={(e) => updateAddress("state", e.target.value)} className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-500 mb-1 block">ZIP</label>
              <input value={form.address.zip} onChange={(e) => updateAddress("zip", e.target.value)} className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm" />
            </div>
          </div>

          {/* Rating & Preferred */}
          <div className="flex items-center gap-6">
            <div>
              <label className="text-xs font-medium text-zinc-500 mb-1 block">Rating</label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button key={star} onClick={() => update("rating", star)} className={`text-lg ${star <= form.rating ? "text-amber-400" : "text-zinc-300 dark:text-zinc-600"}`}>★</button>
                ))}
              </div>
            </div>
            <label className="flex items-center gap-2 cursor-pointer mt-4">
              <input type="checkbox" checked={form.isPreferred} onChange={(e) => update("isPreferred", e.target.checked)} className="rounded" />
              <span className="text-sm text-zinc-700 dark:text-zinc-200">Preferred Supplier</span>
            </label>
          </div>

          {/* Notes */}
          <div>
            <label className="text-xs font-medium text-zinc-500 mb-1 block">Notes</label>
            <textarea value={form.notes || ""} onChange={(e) => update("notes", e.target.value)} rows={2} className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm resize-none" />
          </div>
        </div>
        <div className="px-6 py-4 border-t border-zinc-100 dark:border-zinc-800 flex justify-end gap-2">
          <button onClick={onCancel} className="px-4 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-850">Cancel</button>
          <button onClick={() => onSave(form)} className="px-4 py-2 text-sm rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 font-medium transition-colors">Save Supplier</button>
        </div>
      </div>
    </div>
  );
};

export default function ProcurementSuppliersPage() {
  const { toast } = useToast();
  const [suppliers, setSuppliers] = useState<EnterpriseSupplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<EnterpriseSupplier | null>(null);
  const [viewingSupplier, setViewingSupplier] = useState<EnterpriseSupplier | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<EnterpriseSupplier | null>(null);

  const tenantId = typeof window !== "undefined" ? localStorage.getItem("auth_tenant") || "default" : "default";

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const s = await repository.getAllSuppliers(tenantId);
      setSuppliers(s);
    } catch {
      toast("Failed to load suppliers.", "error");
    } finally {
      setLoading(false);
    }
  }, [tenantId, toast]);

  useEffect(() => {
    loadData();
    const unsub = repository.subscribe(loadData);
    return unsub;
  }, [loadData]);

  async function handleSave(supplier: EnterpriseSupplier) {
    const validation = validateSupplier(supplier);
    if (!validation.valid) {
      toast(validation.errors[0], "error");
      return;
    }
    if (validation.warnings.length > 0) {
      validation.warnings.forEach((w) => toast(w, "warning"));
    }
    try {
      await repository.saveSupplier(tenantId, supplier);
      toast("Supplier saved successfully.", "success");
      setShowCreate(false);
      setEditingSupplier(null);
    } catch (e) {
      toast("Failed to save supplier.", "error");
    }
  }

  async function handleArchive() {
    if (!archiveTarget) return;
    try {
      await repository.archiveSupplier(tenantId, archiveTarget.id);
      toast(`Supplier "${archiveTarget.name}" archived.`, "success");
      setArchiveTarget(null);
    } catch {
      toast("Failed to archive supplier.", "error");
    }
  }

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title="Supplier Management"
        subtitle={`${suppliers.length} suppliers registered`}
      />

      {/* Action Bar */}
      <div className="flex justify-end">
        <button
          onClick={() => setShowCreate(true)}
          className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2"
        >
          <span className="text-lg">+</span> Add Supplier
        </button>
      </div>

      {suppliers.length === 0 && !loading ? (
        <EmptyState
          title="No Suppliers Yet"
          description="Add your first supplier to start managing vendor relationships and creating purchase orders."
          icon="🏭"
        />
      ) : (
        <SupplierTable
          suppliers={suppliers}
          onView={(s) => setViewingSupplier(s)}
          onEdit={(s) => setEditingSupplier(s)}
          onArchive={(s) => setArchiveTarget(s)}
        />
      )}

      {/* Modals */}
      {showCreate && (
        <SupplierForm
          initial={getDefaultSupplier(tenantId)}
          onSave={handleSave}
          onCancel={() => setShowCreate(false)}
        />
      )}
      {editingSupplier && (
        <SupplierForm
          initial={editingSupplier}
          onSave={handleSave}
          onCancel={() => setEditingSupplier(null)}
        />
      )}
      {viewingSupplier && (
        <SupplierCard supplier={viewingSupplier} onClose={() => setViewingSupplier(null)} />
      )}
      {archiveTarget && (
        <ConfirmDialog
          open={!!archiveTarget}
          title="Archive Supplier"
          message={`Are you sure you want to archive "${archiveTarget.name}"? This supplier will no longer be available for new purchase orders.`}
          confirmLabel="Archive"
          onConfirm={handleArchive}
          onCancel={() => setArchiveTarget(null)}
        />
      )}
    </div>
  );
}

