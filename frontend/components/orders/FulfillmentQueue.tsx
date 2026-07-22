"use client";

import React, { useMemo, useState, useEffect } from "react";
import { SalesOrder, Product, Customer } from "@/types/api";
import { updateOrderStatus } from "@/lib/api/orders";
import { formatCurrency } from "@/lib/utils/currency";
import { Play, Package, Truck, Clock, AlertTriangle } from "lucide-react";

interface Props {
  orders: SalesOrder[];
  productsMap: Map<string, Product>;
  customersMap: Map<string, Customer>;
  onOperationComplete: () => void;
  onViewDetails: (order: SalesOrder) => void;
}

export default function FulfillmentQueue({
  orders,
  productsMap,
  customersMap,
  onOperationComplete,
  onViewDetails,
}: Props) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  // Filter for only Pending (including pending_payment) and Processing orders
  const queueOrders = useMemo(() => {
    const targets = new Set(["pending", "pending_payment", "processing"]);
    const filtered = orders.filter((o) => targets.has(o.status.toLowerCase()));
    
    // Sort OLDEST first for fulfillment FIFO prioritization
    return filtered.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  }, [orders]);

  const getTimeWaiting = (createdAt: string): { text: string; urgent: boolean } => {
    const diff = now - new Date(createdAt).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return { text: `${mins}m waiting`, urgent: false };
    const hours = Math.floor(mins / 60);
    if (hours < 24) return { text: `${hours}h waiting`, urgent: hours >= 12 };
    const days = Math.floor(hours / 24);
    return { text: `${days}d waiting`, urgent: true };
  };

  const handleAction = async (id: string, nextStatus: string) => {
    try {
      await updateOrderStatus(id, nextStatus);
      onOperationComplete();
    } catch (e) {
      alert("Fulfillment action state error.");
    }
  };

  if (queueOrders.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center border border-dashed rounded-2xl border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50">
        <Clock className="w-10 h-10 text-zinc-300 mb-3" />
        <h4 className="text-sm font-extrabold text-zinc-800 dark:text-zinc-250 uppercase tracking-wider">
          Fulfillment Queue Empty
        </h4>
        <p className="text-xs text-zinc-450 mt-1 max-w-xs leading-relaxed">
          No orders are currently waiting in Pending, Confirmed, or Processing states. Excellent job!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center text-xs font-bold text-zinc-400 px-1">
        <span>Fulfillment Backlog Queue ({queueOrders.length} orders)</span>
        <span>FIFO Priority Sorted (Oldest First)</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {queueOrders.map((o) => {
          const cust = customersMap.get(o.customer_id);
          const waiting = getTimeWaiting(o.created_at);
          
          // Determine Priority badge based on wait duration
          let priorityLabel = "Standard";
          let priorityBg = "bg-zinc-100 text-zinc-650 dark:bg-zinc-800 dark:text-zinc-300";
          
          if (waiting.urgent) {
            priorityLabel = "High Priority";
            priorityBg = "bg-rose-100 text-rose-700 dark:bg-rose-950/20 dark:text-rose-450";
          } else if (o.status === "processing") {
            priorityLabel = "Active Processing";
            priorityBg = "bg-amber-100 text-amber-700 dark:bg-amber-950/20 dark:text-amber-450";
          }

          return (
            <div
              key={o.id}
              className="p-4 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 flex flex-col justify-between gap-4 transition-all hover:shadow-lg"
            >
              {/* Header metadata row */}
              <div className="flex justify-between items-start">
                <div>
                  <button
                    onClick={() => onViewDetails(o)}
                    className="font-extrabold text-[#8CC0EB] text-sm hover:underline text-left block"
                  >
                    Order {o.order_number}
                  </button>
                  <p className="text-xs font-bold text-zinc-950 dark:text-zinc-50 mt-1">
                    {cust?.name || "Guest Checkout"}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${priorityBg}`}>
                    {priorityLabel}
                  </span>
                  <span className="text-[10px] text-zinc-450 font-bold flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {waiting.text}
                  </span>
                </div>
              </div>

              {/* Items row summary */}
              <div className="bg-zinc-50 dark:bg-zinc-950/20 p-2.5 rounded-xl border border-zinc-150 dark:border-zinc-850 text-xs font-semibold text-zinc-600 dark:text-zinc-350">
                <p className="text-[9px] uppercase font-black text-zinc-400 tracking-wider mb-1">Items list</p>
                <div className="max-h-20 overflow-y-auto space-y-1 pr-1">
                  {o.items?.map((item) => {
                    const prod = productsMap.get(item.product_id);
                    return (
                      <div key={item.id} className="flex justify-between text-[11px]">
                        <span className="truncate max-w-[180px]">{prod?.name || "Product SKU"}</span>
                        <span>Qty: {item.quantity}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Actions footer row */}
              <div className="flex items-center justify-between border-t border-zinc-100 dark:border-zinc-800 pt-3">
                <span className="text-xs font-black text-zinc-950 dark:text-zinc-50">
                  Total: {formatCurrency(Number(o.total_amount))}
                </span>

                <div className="flex gap-2">
                  {/* Action 1: Confirm Pending Order */}
                  {(o.status.toLowerCase() === "pending" || o.status.toLowerCase() === "pending_payment") && (
                    <button
                      onClick={() => handleAction(o.id, "processing")}
                      className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-md shadow-indigo-600/10"
                    >
                      <Play className="w-3.5 h-3.5" /> Confirm
                    </button>
                  )}

                  {/* Action 2: Pack Processing Order */}
                  {o.status.toLowerCase() === "processing" && (
                    <button
                      onClick={() => handleAction(o.id, "packed")}
                      className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-xl bg-amber-650 hover:bg-amber-700 text-white text-xs font-bold transition-all shadow-md shadow-amber-650/10"
                    >
                      <Package className="w-3.5 h-3.5" /> Pack Order
                    </button>
                  )}

                  {/* Action 3: Ship Packed Order */}
                  {o.status.toLowerCase() === "packed" && (
                    <button
                      onClick={() => handleAction(o.id, "shipped")}
                      className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-md shadow-emerald-600/10"
                    >
                      <Truck className="w-3.5 h-3.5" /> Ship Order
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
