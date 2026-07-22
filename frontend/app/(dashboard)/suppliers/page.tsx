"use client";

import React, { useState, useEffect } from "react";
import { Plus, CheckCircle2, ShieldAlert, Phone, Mail, Building, Trash2, Edit2, Eye } from "lucide-react";
import { fetchSuppliers, deleteSupplier } from "@/lib/api/suppliers";
import { Supplier } from "@/types/api";
import SupplierCreateModal from "@/components/suppliers/SupplierCreateModal";
import SupplierEditModal from "@/components/suppliers/SupplierEditModal";
import SupplierDetailModal from "@/components/suppliers/SupplierDetailModal";
import {
  PageHeader,
  StatCard,
  EmptyState,
  ErrorPanel,
  ConfirmDialog,
  TableSkeleton,
  useToast,
} from "@/components/ui";

export default function SuppliersPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const { toast } = useToast();

  // Modals & Action States
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchSuppliers();
      setSuppliers(data);
    } catch (err) {
      console.error(err);
      const error = err as { response?: { data?: { detail?: string } }; message?: string };
      setError(
        error.response?.data?.detail ||
        error.message ||
        "Failed to load suppliers from the backend API."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDeleteConfirm = async () => {
    if (!selectedSupplier) return;
    setDeleting(true);
    try {
      await deleteSupplier(selectedSupplier.id);
      toast("Supplier deleted successfully!", "success");
      setIsDeleteConfirmOpen(false);
      setSelectedSupplier(null);
      loadData();
    } catch (err) {
      console.error(err);
      const e = err as { response?: { data?: { detail?: string } }; message?: string };
      toast(e.response?.data?.detail || e.message || "Failed to delete supplier.", "error");
    } finally {
      setDeleting(false);
    }
  };

  // Client-side filtering by Name, Category, or Email
  const filteredSuppliers = suppliers.filter((supplier) =>
    supplier.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (supplier.category || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (supplier.contact_email || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Sort newest first by default
  const sortedSuppliers = [...filteredSuppliers].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  // KPI Calculations
  const totalSuppliersCount = suppliers.length;
  const verifiedCount = suppliers.filter(s => s.is_verified).length;
  const unverifiedCount = totalSuppliersCount - verifiedCount;

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Suppliers Directory"
          subtitle="Monitor vendor relationships, check verification badges, and check supplier profiles."
        />
        <div className="p-5 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
          <TableSkeleton rows={5} cols={4} />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Suppliers Directory"
          subtitle="Monitor vendor relationships, check verification badges, and check supplier profiles."
        />
        <ErrorPanel message={error} onRetry={loadData} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <PageHeader
        title="Suppliers Directory"
        subtitle="Monitor vendor relationships, check verification badges, and check supplier profiles."
        actions={
          <button
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-zinc-950 dark:bg-zinc-800 border border-zinc-900 dark:border-zinc-750 text-white text-xs font-bold shadow-lg hover:bg-zinc-900 transition-all"
          >
            <Plus className="w-4 h-4" /> Add Vendor
          </button>
        }
      />

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <StatCard
          label="Total Suppliers"
          value={totalSuppliersCount}
          sub="Registered partner companies"
          color="var(--sr-primary)"
        />
        <StatCard
          label="Verified Suppliers"
          value={verifiedCount}
          sub="Passed visual verification"
          color="var(--sr-success)"
        />
        <StatCard
          label="Unverified Suppliers"
          value={unverifiedCount}
          sub="Pending review stack"
          color="var(--sr-warning)"
        />
      </div>

      {/* Control Actions Bar */}
      <div
        className="flex flex-col sm:flex-row gap-4 justify-between items-center p-4 rounded-xl border"
        style={{
          backgroundColor: "var(--sr-surface)",
          borderColor: "var(--sr-border)",
        }}
      >
        <div className="relative w-full sm:max-w-xs">
          <input
            type="text"
            placeholder="Search by name, category, or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-4 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold focus:outline-none"
          />
        </div>
      </div>

      {/* Suppliers Table Card */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-900 bg-white dark:bg-zinc-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs font-semibold">
            <thead>
              <tr className="border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/20 text-zinc-450 text-[10px] uppercase tracking-wider">
                <th className="py-3 px-6">Company</th>
                <th className="py-3 px-6">Category</th>
                <th className="py-3 px-6">Email / Phone</th>
                <th className="py-3 px-6">Verification</th>
                <th className="py-3 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 text-zinc-750 dark:text-zinc-350">
              {sortedSuppliers.length > 0 ? (
                sortedSuppliers.map((supplier) => (
                  <tr key={supplier.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-850/30 transition-colors">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-850 text-zinc-500">
                          <Building className="w-5 h-5" />
                        </div>
                        <span className="font-extrabold text-zinc-950 dark:text-zinc-50">{supplier.name}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-zinc-650 dark:text-zinc-400">
                      {supplier.category || "General / Uncategorized"}
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex flex-col space-y-0.5 text-zinc-500">
                        {supplier.contact_email && (
                          <div className="flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5 text-zinc-400" />
                            <span>{supplier.contact_email}</span>
                          </div>
                        )}
                        {supplier.phone && (
                          <div className="flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-zinc-400" />
                            <span>{supplier.phone}</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      {supplier.is_verified ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-450 border border-emerald-100 dark:border-emerald-900/30">
                          <CheckCircle2 className="w-3 h-3" /> Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-455 border border-amber-100 dark:border-amber-900/30">
                          <ShieldAlert className="w-3 h-3" /> Pending Review
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-3.5 font-bold">
                        <button
                          onClick={() => {
                            setSelectedSupplier(supplier);
                            setIsDetailOpen(true);
                          }}
                          className="inline-flex items-center gap-1 text-indigo-500 hover:text-indigo-700 transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" /> Details
                        </button>
                        <button
                          onClick={() => {
                            setSelectedSupplier(supplier);
                            setIsEditOpen(true);
                          }}
                          className="inline-flex items-center gap-1 text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors"
                        >
                          <Edit2 className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          onClick={() => {
                            setSelectedSupplier(supplier);
                            setIsDeleteConfirmOpen(true);
                          }}
                          className="inline-flex items-center gap-1 text-rose-500 hover:text-rose-700 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="p-0">
                    <EmptyState
                      title="No Suppliers Found"
                      description="There are currently no vendors matching your search queries."
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals & Dialogs */}
      <SupplierCreateModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={(msg) => {
          toast(msg, "success");
          loadData();
        }}
      />

      <SupplierEditModal
        supplier={selectedSupplier}
        isOpen={isEditOpen}
        onClose={() => {
          setIsEditOpen(false);
          setSelectedSupplier(null);
        }}
        onSuccess={(msg) => {
          toast(msg, "success");
          loadData();
        }}
      />

      <SupplierDetailModal
        supplier={selectedSupplier}
        isOpen={isDetailOpen}
        onClose={() => {
          setIsDetailOpen(false);
          setSelectedSupplier(null);
        }}
      />

      <ConfirmDialog
        isOpen={isDeleteConfirmOpen}
        title="Delete Supplier"
        message={`Are you sure you want to delete supplier "${selectedSupplier?.name}"? This action is permanent.`}
        confirmText="Yes, Delete Supplier"
        onConfirm={handleDeleteConfirm}
        onCancel={() => {
          setIsDeleteConfirmOpen(false);
          setSelectedSupplier(null);
        }}
        isDanger
        isLoading={deleting}
      />
    </div>
  );
}
