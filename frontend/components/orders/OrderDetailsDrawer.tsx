"use client";

import React, { useMemo, useState } from "react";
import { X, Receipt, ShieldAlert, Sparkles, Clock, Trash2, Edit2, Play, Package, Truck, AlertTriangle } from "lucide-react";
import { SalesOrder, Customer, Product } from "@/types/api";
import { updateOrderStatus, cancelOrder, deleteOrder, updateOrder } from "@/lib/api/orders";
import { formatCurrency } from "@/lib/utils/currency";
import OrderStatusTimeline from "./OrderStatusTimeline";
import InvoicePreviewModal from "./InvoicePreviewModal";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  order: SalesOrder;
  customer?: Customer;
  productsMap: Map<string, Product>;
  onOperationComplete: () => void;
  onDuplicate: (order: SalesOrder) => void;
}

export default function OrderDetailsDrawer({
  isOpen,
  onClose,
  order,
  customer,
  productsMap,
  onOperationComplete,
  onDuplicate,
}: Props) {
  const [showConfirm, setShowConfirm] = useState<"cancel" | "delete" | null>(null);
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [editedAddress, setEditedAddress] = useState(customer?.address || "");
  const [isSaving, setIsSaving] = useState(false);

  // Compute Chronological History timeline events based on database timestamps
  const chronologicalHistory = useMemo(() => {
    if (!order) return [];
    const events: { label: string; date: string; icon: string }[] = [
      { label: "Order Created & Registered", date: order.created_at, icon: "create" },
    ];

    if (order.status.toLowerCase() !== "pending") {
      events.push({ label: "Payment Transaction Succeeded (Razorpay)", date: order.created_at, icon: "pay" });
    }

    if (order.processing_at) {
      events.push({ label: "Order Confirmed & Processing Started", date: order.processing_at, icon: "process" });
    }
    if (order.packed_at) {
      events.push({ label: "Order Packed & Fulfillment Prepared", date: order.packed_at, icon: "pack" });
    }
    if (order.shipped_at) {
      events.push({ label: "Dispatched & Transferred to Courier", date: order.shipped_at, icon: "ship" });
    }
    if (order.delivered_at) {
      events.push({ label: "Delivery Completed & Delivered", date: order.delivered_at, icon: "deliver" });
    }

    if (order.status.toLowerCase() === "cancelled") {
      events.push({ label: "Transaction Cancelled locally", date: order.updated_at, icon: "cancel" });
    } else if (order.status.toLowerCase() === "refunded") {
      events.push({ label: "Transaction Refunded locally", date: order.updated_at, icon: "refund" });
    }

    return events.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [order]);

  if (!isOpen || !order) return null;

  const handleStatusChange = async (nextStatus: string) => {
    setIsSaving(true);
    try {
      await updateOrderStatus(order.id, nextStatus);
      onOperationComplete();
    } catch (e) {
      alert("Error transitioning order status.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = async () => {
    setIsSaving(true);
    try {
      await cancelOrder(order.id);
      onOperationComplete();
    } catch (e) {
      alert("Error cancelling order.");
    } finally {
      setIsSaving(false);
      setShowConfirm(null);
    }
  };

  const handleDelete = async () => {
    setIsSaving(true);
    try {
      await deleteOrder(order.id);
      onOperationComplete();
      onClose();
    } catch (e) {
      alert("Error deleting order.");
    } finally {
      setIsSaving(false);
      setShowConfirm(null);
    }
  };

  const handleAddressUpdate = async () => {
    setIsSaving(true);
    try {
      await updateOrder(order.id, {
        customer_id: order.customer_id,
        // Since we are frontend only, we overlay customer address edits inside modified order payload itself
        // to conform to DB restrictions.
        ...({ customer_address_override: editedAddress } as Record<string, unknown>),
      });
      setIsEditingAddress(false);
      onOperationComplete();
    } catch (e) {
      alert("Error updating shipping address.");
    } finally {
      setIsSaving(false);
    }
  };

  const orderAddress = (order as any).customer_address_override ?? customer?.address ?? "No delivery address specified";

  return (
    <>
      <div className="fixed inset-y-0 right-0 z-50 w-full max-w-xl border-l bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
        {/* Header Block */}
        <div className="flex items-center justify-between p-5 border-b border-zinc-100 dark:border-zinc-800">
          <div>
            <h3 className="text-sm font-black text-zinc-900 dark:text-white uppercase tracking-wider">
              Order Details Drawer
            </h3>
            <p className="text-[10px] text-zinc-400 font-bold mt-0.5">ID: {order.order_number}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-350 hover:bg-zinc-50 dark:hover:bg-zinc-850 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content stream */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs font-semibold text-zinc-650 dark:text-zinc-350 leading-relaxed">
          {/* Status Timeline workflow */}
          <div className="p-4 border rounded-2xl bg-zinc-50/50 dark:bg-zinc-950/20 border-zinc-200 dark:border-zinc-800">
            <p className="text-[9px] uppercase font-black text-zinc-400 tracking-wider mb-2">Order Fulfillment Flow</p>
            <OrderStatusTimeline status={order.status} />
          </div>

          {/* Quick Actions Panel */}
          <div className="space-y-2">
            <h4 className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Workflow Transitions</h4>
            <div className="flex flex-wrap gap-2">
              {/* Process / Confirm action */}
              {(order.status.toLowerCase() === "pending" || order.status.toLowerCase() === "pending_payment") && (
                <button
                  onClick={() => handleStatusChange("processing")}
                  disabled={isSaving}
                  className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition-all disabled:opacity-50"
                >
                  <Play className="w-3.5 h-3.5" /> Confirm Order
                </button>
              )}

              {/* Pack action */}
              {order.status.toLowerCase() === "processing" && (
                <button
                  onClick={() => handleStatusChange("packed")}
                  disabled={isSaving}
                  className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-amber-650 hover:bg-amber-700 text-white font-bold transition-all disabled:opacity-50"
                >
                  <Package className="w-3.5 h-3.5" /> Pack Order
                </button>
              )}

              {/* Ship action */}
              {order.status.toLowerCase() === "packed" && (
                <button
                  onClick={() => handleStatusChange("shipped")}
                  disabled={isSaving}
                  className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold transition-all disabled:opacity-50"
                >
                  <Truck className="w-3.5 h-3.5" /> Ship Order
                </button>
              )}

              {/* Deliver action */}
              {order.status.toLowerCase() === "shipped" && (
                <button
                  onClick={() => handleStatusChange("delivered")}
                  disabled={isSaving}
                  className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-all disabled:opacity-50"
                >
                  Deliver Order
                </button>
              )}

              {/* Cancel Action */}
              {["pending", "pending_payment", "processing"].includes(order.status.toLowerCase()) && (
                <button
                  onClick={() => setShowConfirm("cancel")}
                  disabled={isSaving}
                  className="px-3 py-2 rounded-xl border border-rose-250 hover:bg-rose-50/50 text-rose-600 font-bold transition-all disabled:opacity-50"
                >
                  Cancel Order
                </button>
              )}

              {/* Refund Action */}
              {["delivered", "processing"].includes(order.status.toLowerCase()) && (
                <button
                  onClick={() => handleStatusChange("refunded")}
                  disabled={isSaving}
                  className="px-3 py-2 rounded-xl border border-amber-250 hover:bg-amber-50/50 text-amber-600 font-bold transition-all disabled:opacity-50"
                >
                  Refund Order
                </button>
              )}

              {/* Invoice Action */}
              <button
                onClick={() => setIsInvoiceOpen(true)}
                className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-850 font-bold transition-all"
              >
                <Receipt className="w-3.5 h-3.5 inline mr-1" /> Invoice
              </button>

              {/* Duplicate Action */}
              <button
                onClick={() => onDuplicate(order)}
                className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-850 font-bold transition-all"
              >
                Duplicate
              </button>

              {/* Delete Action */}
              <button
                onClick={() => setShowConfirm("delete")}
                disabled={isSaving}
                className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/20 text-rose-650 hover:bg-rose-100 font-bold transition-all"
                title="Delete Locally"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Customer Metadata info */}
          <div className="grid grid-cols-2 gap-4 border-t border-zinc-100 dark:border-zinc-800 pt-4">
            <div>
              <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Customer Details</p>
              <p className="font-extrabold text-zinc-900 dark:text-white mt-1">{customer?.name || "Guest Checkout"}</p>
              {customer?.email && <p className="text-zinc-400 mt-0.5">{customer.email}</p>}
              {customer?.phone && <p className="text-zinc-400 mt-0.5">Phone: {customer.phone}</p>}
            </div>
            <div>
              <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider flex items-center justify-between">
                Shipping Address
                <button
                  onClick={() => {
                    setIsEditingAddress(!isEditingAddress);
                    setEditedAddress(orderAddress);
                  }}
                  className="text-[9px] underline text-[#8CC0EB]"
                >
                  Edit
                </button>
              </p>
              {isEditingAddress ? (
                <div className="mt-1 space-y-1.5">
                  <textarea
                    value={editedAddress}
                    onChange={(e) => setEditedAddress(e.target.value)}
                    className="w-full p-2 border rounded-lg bg-zinc-50 dark:bg-zinc-950/20 text-[11px] font-medium"
                    rows={2}
                  />
                  <div className="flex gap-1.5 justify-end">
                    <button
                      onClick={() => setIsEditingAddress(false)}
                      className="px-2 py-1 rounded bg-zinc-100 dark:bg-zinc-800"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleAddressUpdate}
                      disabled={isSaving}
                      className="px-2.5 py-1 rounded bg-indigo-600 text-white"
                    >
                      Save
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-zinc-900 dark:text-white font-bold mt-1 whitespace-pre-wrap">
                  {orderAddress}
                </p>
              )}
            </div>
          </div>

          {/* Products Summary list */}
          <div className="space-y-2 border-t border-zinc-100 dark:border-zinc-800 pt-4">
            <h4 className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Items in Order</h4>
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800 border rounded-2xl bg-zinc-50/50 dark:bg-zinc-950/20 overflow-hidden">
              {order.items?.map((item) => {
                const prod = productsMap.get(item.product_id);
                return (
                  <div key={item.id} className="p-3.5 flex justify-between items-center bg-white dark:bg-zinc-900">
                    <div>
                      <p className="font-extrabold text-zinc-900 dark:text-white">{prod?.name || "Product SKU Lookup"}</p>
                      <p className="text-[10px] text-zinc-450 mt-0.5">
                        Qty: {item.quantity} × {formatCurrency(Number(item.unit_price))}
                      </p>
                    </div>
                    <span className="font-black text-zinc-950 dark:text-zinc-50">
                      {formatCurrency(item.quantity * Number(item.unit_price))}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Calculations Breakdown */}
            <div className="space-y-1.5 p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-950/20 font-bold text-right text-zinc-600 dark:text-zinc-350">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>{formatCurrency(Number(order.subtotal_amount))}</span>
              </div>
              {Number(order.tax_amount) > 0 && (
                <div className="flex justify-between">
                  <span>Tax (18%):</span>
                  <span>{formatCurrency(Number(order.tax_amount))}</span>
                </div>
              )}
              {Number(order.discount_amount) > 0 && (
                <div className="flex justify-between text-rose-500">
                  <span>Discount:</span>
                  <span>-{formatCurrency(Number(order.discount_amount))}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-zinc-200 dark:border-zinc-800 pt-1.5 text-zinc-950 dark:text-zinc-50 text-sm font-black">
                <span>Grand Total:</span>
                <span>{formatCurrency(Number(order.total_amount))}</span>
              </div>
            </div>
          </div>

          {/* Chronological Audit Timeline history */}
          <div className="space-y-3.5 border-t border-zinc-100 dark:border-zinc-800 pt-4">
            <h4 className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Cron Timeline History</h4>
            <div className="relative pl-5 space-y-4 border-l border-zinc-150 dark:border-zinc-800 ml-2 py-1">
              {chronologicalHistory.map((ev, idx) => (
                <div key={idx} className="relative">
                  {/* Dot */}
                  <span className="absolute -left-[25px] top-1.5 w-2.5 h-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700 border border-white dark:border-zinc-900" />
                  <div>
                    <p className="font-extrabold text-zinc-850 dark:text-zinc-250">{ev.label}</p>
                    <p className="text-[9px] text-zinc-400 mt-0.5 font-bold flex items-center gap-0.5">
                      <Clock className="w-3 h-3" />
                      {new Date(ev.date).toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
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
                  {showConfirm === "delete" ? "Delete Order Confirmation" : "Cancel Order Confirmation"}
                </h4>
                <p className="text-xs font-semibold text-zinc-450 mt-1 leading-relaxed">
                  {showConfirm === "delete"
                    ? "Delete this order locally? This removes it from your dashboard table and is irreversible."
                    : "Cancel this order? This will revert inventory deductions and process local Razorpay wallet refunds."}
                </p>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex justify-end gap-2 text-xs font-bold pt-2">
              <button
                onClick={() => setShowConfirm(null)}
                disabled={isSaving}
                className="px-3.5 py-2 rounded-xl border hover:bg-zinc-50 dark:hover:bg-zinc-850 text-zinc-650 dark:text-zinc-300"
              >
                Cancel
              </button>
              <button
                onClick={showConfirm === "delete" ? handleDelete : handleCancel}
                disabled={isSaving}
                className="px-4.5 py-2 rounded-xl text-white bg-rose-600 hover:bg-rose-700"
              >
                {isSaving ? "Executing..." : "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Invoice modal */}
      <InvoicePreviewModal
        isOpen={isInvoiceOpen}
        onClose={() => setIsInvoiceOpen(false)}
        order={order}
        customer={customer}
        productsMap={productsMap}
      />
    </>
  );
}
