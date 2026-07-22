"use client";

import React, { useMemo, useState } from "react";
import { SalesOrder, Customer, Product } from "@/types/api";
import { formatCurrency } from "@/lib/utils/currency";
import { Search, Receipt, ShoppingBag } from "lucide-react";
import InvoicePreviewModal from "@/components/orders/InvoicePreviewModal";

interface Props {
  customerId: string;
  orders: SalesOrder[];
  customer?: Customer;
  productsMap: Map<string, Product>;
}

export default function RecentOrdersSearch({
  customerId,
  orders,
  customer,
  productsMap,
}: Props) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState<SalesOrder | null>(null);

  const customerOrders = useMemo(() => {
    return orders.filter((o) => o.customer_id === customerId);
  }, [orders, customerId]);

  const filtered = useMemo(() => {
    return customerOrders.filter((o) => {
      const q = searchTerm.toLowerCase();
      const oNum = (o.order_number || "").toLowerCase();
      const status = (o.status || "").toLowerCase();
      const date = new Date(o.created_at).toLocaleDateString("en-IN").toLowerCase();
      const total = String(o.total_amount);

      return (
        oNum.includes(q) ||
        status.includes(q) ||
        date.includes(q) ||
        total.includes(q)
      );
    });
  }, [customerOrders, searchTerm]);

  const getStatusBadge = (status: string) => {
    const val = status.toLowerCase();
    if (["pending", "pending_payment"].includes(val)) {
      return "bg-zinc-150 text-zinc-650 dark:bg-zinc-800 dark:text-zinc-350";
    }
    if (val === "processing") {
      return "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/20 dark:text-indigo-400";
    }
    if (["delivered", "completed"].includes(val)) {
      return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400";
    }
    return "bg-rose-50 text-rose-700 dark:bg-rose-950/20 dark:text-rose-450";
  };

  return (
    <div className="space-y-4">
      {/* Search toolbar */}
      <div className="flex justify-between items-center gap-4 text-xs font-bold">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
          <input
            type="text"
            placeholder="Search purchases by No, Date, Status, Total..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9.5 pr-4 py-2 border rounded-xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-xs font-medium focus:outline-none"
          />
        </div>
        <span className="text-zinc-400 text-[10px] uppercase tracking-wider">
          Found {filtered.length} matching purchases
        </span>
      </div>

      {/* Orders Grid/Table */}
      {filtered.length === 0 ? (
        <div className="text-center py-12 text-zinc-450 border border-dashed rounded-2xl border-zinc-200 dark:border-zinc-800">
          <ShoppingBag className="w-8 h-8 mx-auto mb-2 text-zinc-300" />
          <p className="text-[10px] uppercase font-black">No matching orders found</p>
        </div>
      ) : (
        <div className="border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs font-semibold">
              <thead>
                <tr className="bg-zinc-50 dark:bg-zinc-950/20 border-b border-zinc-200 dark:border-zinc-800 text-zinc-400 text-[10px] uppercase tracking-wider">
                  <th className="p-3.5">Order No</th>
                  <th className="p-3.5">Date</th>
                  <th className="p-3.5">Products Summary</th>
                  <th className="p-3.5 text-right">Total Amount</th>
                  <th className="p-3.5 text-center">Status</th>
                  <th className="p-3.5 text-center">Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-850">
                {filtered.map((o) => (
                  <tr key={o.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-950/5">
                    <td className="p-3.5 font-extrabold text-zinc-950 dark:text-zinc-50">
                      {o.order_number}
                    </td>
                    <td className="p-3.5 font-bold text-zinc-450 text-[10px]">
                      {new Date(o.created_at).toLocaleDateString("en-IN")}
                    </td>
                    <td className="p-3.5 font-medium truncate max-w-[200px]">
                      {o.items && o.items.length > 0 ? (
                        <span>
                          {productsMap.get(o.items[0].product_id)?.name || "Product Lookup"}
                          {o.items.length > 1 ? ` (+${o.items.length - 1} more)` : ""}
                        </span>
                      ) : (
                        "No items"
                      )}
                    </td>
                    <td className="p-3.5 text-right font-black text-zinc-905 dark:text-zinc-50">
                      {formatCurrency(Number(o.total_amount))}
                    </td>
                    <td className="p-3.5 text-center">
                      <span className={`inline-flex items-center justify-center px-2.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider ${getStatusBadge(o.status)}`}>
                        {o.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-center">
                      <button
                        onClick={() => setSelectedInvoiceOrder(o)}
                        className="p-1 rounded bg-zinc-50 dark:bg-zinc-800 text-zinc-650 hover:text-indigo-650 dark:text-zinc-350 dark:hover:text-[#8CC0EB]"
                        title="View & Print Invoice"
                      >
                        <Receipt className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Invoice modal */}
      {selectedInvoiceOrder && (
        <InvoicePreviewModal
          isOpen={!!selectedInvoiceOrder}
          onClose={() => setSelectedInvoiceOrder(null)}
          order={selectedInvoiceOrder}
          customer={customer}
          productsMap={productsMap}
        />
      )}
    </div>
  );
}
