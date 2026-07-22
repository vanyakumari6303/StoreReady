"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PageHeader, useToast, EmptyState } from "@/components/ui";
import { LocalProcurementRepository } from "@/lib/procurement/procurement-repository";
import { createProcurementEngine } from "@/lib/procurement/procurement-engine";
import { generateProcessingId } from "@/lib/procurement/engine/helpers";
import type { PurchaseOrder, GoodsReceiptNote, GRNLineItem } from "@/lib/procurement/types";
import ProcurementStatusBadge from "@/components/procurement/ProcurementStatusBadge";
import GoodsReceiptWizard from "@/components/procurement/GoodsReceiptWizard";

const repository = new LocalProcurementRepository();
const engine = createProcurementEngine({ repository });

export default function GoodsReceiptsPage() {
  const { toast } = useToast();
  const [goodsReceipts, setGoodsReceipts] = useState<GoodsReceiptNote[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [showWizard, setShowWizard] = useState(false);

  const tenantId = typeof window !== "undefined" ? localStorage.getItem("auth_tenant") || "default" : "default";

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [grn, po] = await Promise.all([
        repository.getAllGoodsReceipts(tenantId),
        repository.getAllPurchaseOrders(tenantId),
      ]);
      setGoodsReceipts(grn);
      setPurchaseOrders(po);
    } catch {
      toast("Failed to load goods receipts.", "error");
    } finally {
      setLoading(false);
    }
  }, [tenantId, toast]);

  useEffect(() => {
    loadData();
    const unsub = repository.subscribe(loadData);
    return unsub;
  }, [loadData]);

  async function handleProcessGRN(poId: string, items: GRNLineItem[]) {
    try {
      const result = await engine.processGoodsReceipt(tenantId, {
        purchaseOrderId: poId,
        receivedItems: items,
        processingId: generateProcessingId(),
        processedBy: "System Administrator",
      });
      if (result.success) {
        toast(`GRN ${result.goodsReceipt?.grnNumber} processed successfully.`, "success");
        setShowWizard(false);
      } else {
        toast(result.errors[0] || "Failed to process GRN.", "error");
      }
    } catch {
      toast("Failed to process goods receipt.", "error");
    }
  }

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title="Goods Receipts"
        subtitle={`${goodsReceipts.length} receipts processed`}
      />

      <div className="flex justify-end">
        <button
          onClick={() => setShowWizard(true)}
          className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition-colors flex items-center gap-2"
        >
          <span className="text-lg">+</span> Receive Goods
        </button>
      </div>

      {goodsReceipts.length === 0 && !loading ? (
        <EmptyState title="No Goods Receipts" description="Process your first goods receipt to track deliveries." icon="📦" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-zinc-50 dark:bg-zinc-900/60 text-zinc-500 dark:text-zinc-400 text-xs uppercase tracking-wider">
                <th className="px-4 py-3 text-left">GRN Number</th>
                <th className="px-4 py-3 text-left">PO Number</th>
                <th className="px-4 py-3 text-left">Supplier</th>
                <th className="px-4 py-3 text-center">Items</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Received</th>
                <th className="px-4 py-3 text-center">Inventory</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {goodsReceipts
                .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                .map((grn) => (
                <tr key={grn.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-850/30 transition-colors">
                  <td className="px-4 py-3 font-mono font-semibold text-emerald-600 dark:text-emerald-400">{grn.grnNumber}</td>
                  <td className="px-4 py-3 font-mono text-indigo-600 dark:text-indigo-400">{grn.poNumber}</td>
                  <td className="px-4 py-3 text-zinc-700 dark:text-zinc-200">{grn.supplierName}</td>
                  <td className="px-4 py-3 text-center text-zinc-500">{grn.receivedItems.length}</td>
                  <td className="px-4 py-3"><ProcurementStatusBadge status={grn.status} type="grn" /></td>
                  <td className="px-4 py-3 text-xs text-zinc-500">{new Date(grn.receivedAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3 text-center">
                    {grn.inventoryUpdated ? (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 font-medium">Updated</span>
                    ) : (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 font-medium">Pending</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showWizard && (
        <GoodsReceiptWizard
          purchaseOrders={purchaseOrders}
          onSave={handleProcessGRN}
          onCancel={() => setShowWizard(false)}
        />
      )}
    </div>
  );
}
