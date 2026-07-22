"use client";

import React, { useState } from "react";
import { Download, CheckSquare, Trash2, ShieldAlert, Sparkles } from "lucide-react";
import { updateOrderStatus, deleteOrder } from "@/lib/api/orders";

interface Props {
  selectedIds: string[];
  onClearSelection: () => void;
  onOperationComplete: () => void;
  onExport: (format: "csv" | "json", target: "selected") => void;
}

export default function BulkOperationsBar({
  selectedIds,
  onClearSelection,
  onOperationComplete,
  onExport,
}: Props) {
  const [showConfirm, setShowConfirm] = useState<"status" | "delete" | null>(null);
  const [pendingStatus, setPendingStatus] = useState<string>("");
  const [isProcessing, setIsProcessing] = useState(false);

  if (selectedIds.length === 0) return null;

  const handleBulkStatusUpdate = async (status: string) => {
    setPendingStatus(status);
    setShowConfirm("status");
  };

  const handleBulkDeleteClick = () => {
    setShowConfirm("delete");
  };

  const executeBulkStatusUpdate = async () => {
    setIsProcessing(true);
    try {
      await Promise.all(selectedIds.map((id) => updateOrderStatus(id, pendingStatus)));
      onClearSelection();
      onOperationComplete();
    } catch (e) {
      alert("Error executing bulk status changes.");
    } finally {
      setIsProcessing(false);
      setShowConfirm(null);
    }
  };

  const executeBulkDelete = async () => {
    setIsProcessing(true);
    try {
      await Promise.all(selectedIds.map((id) => deleteOrder(id)));
      onClearSelection();
      onOperationComplete();
    } catch (e) {
      alert("Error executing bulk deletions.");
    } finally {
      setIsProcessing(false);
      setShowConfirm(null);
    }
  };

  return (
    <>
      {/* Floating Bottom Bar */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 w-[90%] max-w-4xl p-4 rounded-2xl border bg-zinc-950/95 dark:bg-zinc-900/95 border-zinc-800 dark:border-zinc-750 shadow-2xl text-white flex flex-col md:flex-row items-center justify-between gap-4 animate-in slide-in-from-bottom-5 duration-300">
        <div className="flex items-center gap-3">
          <CheckSquare className="w-5 h-5 text-[#8CC0EB]" />
          <div>
            <span className="font-extrabold text-sm">{selectedIds.length} orders selected</span>
            <button
              onClick={onClearSelection}
              className="text-xs text-zinc-400 hover:text-white font-bold ml-2.5 underline"
            >
              Clear
            </button>
          </div>
        </div>

        {/* Action Panel buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Status changes group */}
          <button
            onClick={() => handleBulkStatusUpdate("processing")}
            className="px-3 py-1.5 rounded-xl border border-zinc-800 hover:bg-zinc-850 text-xs font-bold transition-all"
          >
            Mark Processing
          </button>
          <button
            onClick={() => handleBulkStatusUpdate("packed")}
            className="px-3 py-1.5 rounded-xl border border-zinc-800 hover:bg-zinc-850 text-xs font-bold transition-all"
          >
            Mark Packed
          </button>
          <button
            onClick={() => handleBulkStatusUpdate("shipped")}
            className="px-3 py-1.5 rounded-xl border border-zinc-800 hover:bg-zinc-850 text-xs font-bold transition-all"
          >
            Mark Shipped
          </button>
          <button
            onClick={() => handleBulkStatusUpdate("delivered")}
            className="px-3 py-1.5 rounded-xl border border-zinc-800 hover:bg-zinc-850 text-xs font-bold transition-all"
          >
            Mark Delivered
          </button>

          {/* Export tools */}
          <div className="h-5 w-[1px] bg-zinc-800 mx-1" />
          <button
            onClick={() => onExport("csv", "selected")}
            className="p-2 rounded-xl border border-zinc-800 hover:bg-zinc-850"
            title="Export Selected to CSV"
          >
            <span className="text-[10px] font-black mr-1 uppercase">CSV</span>
            <Download className="w-4 h-4 inline" />
          </button>
          <button
            onClick={() => onExport("json", "selected")}
            className="p-2 rounded-xl border border-zinc-800 hover:bg-zinc-850"
            title="Export Selected to JSON"
          >
            <span className="text-[10px] font-black mr-1 uppercase">JSON</span>
            <Download className="w-4 h-4 inline" />
          </button>

          {/* Destructive Delete operations */}
          <div className="h-5 w-[1px] bg-zinc-800 mx-1" />
          <button
            onClick={handleBulkDeleteClick}
            className="p-2 rounded-xl bg-rose-650 hover:bg-rose-700 text-white font-bold transition-all"
            title="Delete Selected"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Confirmation Modals */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs">
          <div className="relative w-full max-w-sm rounded-2xl border bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex gap-3 items-start">
              <ShieldAlert className="w-6 h-6 text-rose-500 flex-shrink-0" />
              <div>
                <h4 className="text-sm font-black text-zinc-900 dark:text-white uppercase tracking-wider">
                  {showConfirm === "delete" ? "Bulk Deletion Confirmation" : "Bulk Transition Confirmation"}
                </h4>
                <p className="text-xs font-semibold text-zinc-450 mt-1 leading-relaxed">
                  {showConfirm === "delete"
                    ? `Are you sure you want to delete ${selectedIds.length} orders locally? This action cannot be undone.`
                    : `Modify the state of ${selectedIds.length} selected orders to "${pendingStatus}"?`}
                </p>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex justify-end gap-2 text-xs font-bold pt-2">
              <button
                onClick={() => setShowConfirm(null)}
                disabled={isProcessing}
                className="px-3.5 py-2 rounded-xl border hover:bg-zinc-50 dark:hover:bg-zinc-850 text-zinc-650 dark:text-zinc-300"
              >
                Cancel
              </button>
              <button
                onClick={showConfirm === "delete" ? executeBulkDelete : executeBulkStatusUpdate}
                disabled={isProcessing}
                className={`px-4.5 py-2 rounded-xl text-white ${
                  showConfirm === "delete" ? "bg-rose-600 hover:bg-rose-700" : "bg-indigo-600 hover:bg-indigo-700"
                }`}
              >
                {isProcessing ? "Processing..." : "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
