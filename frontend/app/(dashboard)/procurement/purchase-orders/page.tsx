"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PageHeader, useToast, EmptyState, ConfirmDialog } from "@/components/ui";
import { LocalProcurementRepository } from "@/lib/procurement/procurement-repository";
import { createProcurementEngine } from "@/lib/procurement/procurement-engine";
import { getApprovalSummary } from "@/lib/procurement/engine/approval";
import type { PurchaseOrder, EnterpriseSupplier, POLineItem } from "@/lib/procurement/types";
import PurchaseOrderTable from "@/components/procurement/PurchaseOrderTable";
import PurchaseOrderWizard from "@/components/procurement/PurchaseOrderWizard";
import ApprovalTimeline from "@/components/procurement/ApprovalTimeline";

const repository = new LocalProcurementRepository();
const engine = createProcurementEngine({ repository });

export default function PurchaseOrdersPage() {
  const { toast } = useToast();
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [suppliers, setSuppliers] = useState<EnterpriseSupplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [showWizard, setShowWizard] = useState(false);
  const [viewingPO, setViewingPO] = useState<PurchaseOrder | null>(null);
  const [cancelTarget, setCancelTarget] = useState<PurchaseOrder | null>(null);

  const tenantId = typeof window !== "undefined" ? localStorage.getItem("auth_tenant") || "default" : "default";

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [po, sup] = await Promise.all([
        repository.getAllPurchaseOrders(tenantId),
        repository.getAllSuppliers(tenantId),
      ]);
      setPurchaseOrders(po);
      setSuppliers(sup);
    } catch {
      toast("Failed to load purchase orders.", "error");
    } finally {
      setLoading(false);
    }
  }, [tenantId, toast]);

  useEffect(() => {
    loadData();
    const unsub = repository.subscribe(loadData);
    return unsub;
  }, [loadData]);

  async function handleCreatePO(supplierId: string, lineItems: POLineItem[], notes: string) {
    try {
      const result = await engine.createPurchaseOrder(tenantId, {
        supplierId,
        lineItems,
        internalNotes: notes,
      });
      if (result.success) {
        toast(`Purchase order ${result.purchaseOrder?.poNumber} created.`, "success");
        setShowWizard(false);
      } else {
        toast(result.errors[0] || "Failed to create PO.", "error");
      }
    } catch {
      toast("Failed to create purchase order.", "error");
    }
  }

  async function handleDuplicate(po: PurchaseOrder) {
    try {
      const dup = await repository.duplicatePurchaseOrder(tenantId, po.id);
      toast(`Purchase order duplicated as ${dup.poNumber}.`, "success");
    } catch {
      toast("Failed to duplicate purchase order.", "error");
    }
  }

  async function handleCancel() {
    if (!cancelTarget) return;
    try {
      const updatedPO = { ...cancelTarget, status: "cancelled" as const };
      await repository.savePurchaseOrder(tenantId, updatedPO);
      toast(`PO ${cancelTarget.poNumber} cancelled.`, "success");
      setCancelTarget(null);
    } catch {
      toast("Failed to cancel purchase order.", "error");
    }
  }

  async function handleSubmitForApproval(po: PurchaseOrder) {
    try {
      const result = await engine.submitForApproval(tenantId, po.id);
      if (result.success) {
        toast(`PO ${po.poNumber} submitted for approval.`, "success");
      } else {
        toast(result.errors[0], "error");
      }
    } catch {
      toast("Failed to submit for approval.", "error");
    }
  }

  async function handleApprove(po: PurchaseOrder, role: string) {
    try {
      const result = await engine.approvePurchaseOrder(tenantId, po.id, role, "System Administrator", "Approved via dashboard");
      if (result.success) {
        toast(`PO ${po.poNumber} approved by ${role}.`, "success");
        setViewingPO(result.purchaseOrder || null);
      } else {
        toast(result.errors[0], "error");
      }
    } catch {
      toast("Failed to approve.", "error");
    }
  }



  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title="Purchase Orders"
        subtitle={`${purchaseOrders.length} purchase orders`}
      />

      <div className="flex justify-end">
        <button
          onClick={() => setShowWizard(true)}
          className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2"
        >
          <span className="text-lg">+</span> New Purchase Order
        </button>
      </div>

      {purchaseOrders.length === 0 && !loading ? (
        <EmptyState title="No Purchase Orders" description="Create your first purchase order to start tracking procurement." icon="📋" />
      ) : (
        <PurchaseOrderTable
          purchaseOrders={purchaseOrders}
          onView={(po) => setViewingPO(po)}
          onDuplicate={handleDuplicate}
          onCancel={(po) => setCancelTarget(po)}
        />
      )}

      {showWizard && (
        <PurchaseOrderWizard
          suppliers={suppliers}
          onSave={handleCreatePO}
          onCancel={() => setShowWizard(false)}
        />
      )}
      {viewingPO && (
        <PODetailView
          po={viewingPO}
          onClose={() => setViewingPO(null)}
          onSubmitForApproval={handleSubmitForApproval}
          onApprove={handleApprove}
        />
      )}
      {cancelTarget && (
        <ConfirmDialog
          open={!!cancelTarget}
          title="Cancel Purchase Order"
          message={`Are you sure you want to cancel PO "${cancelTarget.poNumber}"?`}
          confirmLabel="Cancel PO"
          onConfirm={handleCancel}
          onCancel={() => setCancelTarget(null)}
        />
      )}
    </div>
  );
}

interface PODetailViewProps {
  po: PurchaseOrder;
  onClose: () => void;
  onSubmitForApproval: (po: PurchaseOrder) => void;
  onApprove: (po: PurchaseOrder, role: string) => void;
}

const PODetailView = ({ po, onClose, onSubmitForApproval, onApprove }: PODetailViewProps) => {
  const summary = getApprovalSummary(po);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="w-full max-w-3xl bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-zinc-200 dark:border-zinc-700 overflow-hidden max-h-[90vh] overflow-y-auto font-sans">
        <div className="px-6 py-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between sticky top-0 bg-white dark:bg-zinc-900 z-10">
          <div>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">
              <span className="font-mono text-indigo-600 dark:text-indigo-400">{po.poNumber}</span>
            </h2>
            <p className="text-xs text-zinc-400">{po.supplierName}</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800" aria-label="Close details">
            <svg className="w-5 h-5 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="px-6 py-5 space-y-5">
          {/* Line Items */}
          <div>
            <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">Line Items</h4>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-zinc-400 border-b border-zinc-100 dark:border-zinc-800 text-left">
                  <th className="py-2">Product</th>
                  <th className="text-right py-2">Qty</th>
                  <th className="text-right py-2">Unit Cost</th>
                  <th className="text-right py-2">Total</th>
                  <th className="text-right py-2">Received</th>
                </tr>
              </thead>
              <tbody>
                {po.lineItems.map((item) => (
                  <tr key={item.id} className="border-b border-zinc-50 dark:border-zinc-800">
                    <td className="py-2 text-zinc-700 dark:text-zinc-200">{item.productName}</td>
                    <td className="py-2 text-right">{item.quantity}</td>
                    <td className="py-2 text-right">₹{item.unitCost.toLocaleString()}</td>
                    <td className="py-2 text-right font-medium">₹{(item.quantity * item.unitCost).toLocaleString()}</td>
                    <td className="py-2 text-right text-emerald-650">{item.receivedQuantity || 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="grid grid-cols-2 gap-3 text-sm bg-zinc-50 dark:bg-zinc-800/50 rounded-xl p-4">
            <div className="flex justify-between"><span className="text-zinc-500">Subtotal</span><span className="font-medium">₹{po.subtotal.toLocaleString()}</span></div>
            <div className="flex justify-between"><span className="text-zinc-500">Tax ({po.taxRate}%)</span><span>₹{po.taxAmount.toLocaleString()}</span></div>
            <div className="flex justify-between"><span className="text-zinc-500">Shipping</span><span>₹{po.shippingCost.toLocaleString()}</span></div>
            <div className="flex justify-between"><span className="text-zinc-500">Discount</span><span className="text-emerald-600">-₹{po.discountAmount.toLocaleString()}</span></div>
            <div className="col-span-2 flex justify-between border-t border-zinc-250 dark:border-zinc-700 pt-2 mt-1">
              <span className="font-bold text-zinc-900 dark:text-zinc-50">Total</span>
              <span className="font-bold text-lg text-indigo-600 dark:text-indigo-400">₹{po.totalAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
            </div>
          </div>

          {/* Approval Timeline */}
          <ApprovalTimeline
            approvalHistory={po.approvalHistory}
            requiredRoles={summary.requiredRoles}
            pendingRoles={summary.pendingRoles}
          />

          {/* Actions */}
          <div className="flex gap-2 justify-end">
            {po.status === "draft" && (
              <button onClick={() => onSubmitForApproval(po)} className="px-4 py-2 text-sm rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 font-medium">
                Submit for Approval
              </button>
            )}
            {po.status === "pending_approval" && summary.pendingRoles.length > 0 && (
              <button onClick={() => onApprove(po, summary.pendingRoles[0])} className="px-4 py-2 text-sm rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 font-medium">
                Approve as {summary.pendingRoles[0]}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
