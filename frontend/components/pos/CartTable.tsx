"use client";

import React from "react";
import type { PosCartItem } from "@/lib/pos/types";

interface Props {
  cart: PosCartItem[];
  onUpdateQty: (productId: string, qty: number) => void;
  onRemove: (productId: string) => void;
}

export default function CartTable({ cart, onUpdateQty, onRemove }: Props) {
  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
      <table className="w-full text-sm font-sans">
        <thead>
          <tr className="bg-zinc-50 dark:bg-zinc-900/60 text-zinc-500 text-xs uppercase tracking-wider text-left border-b border-zinc-200 dark:border-zinc-800">
            <th className="px-4 py-3">Item Description</th>
            <th className="px-4 py-3 text-right">Price</th>
            <th className="px-4 py-3 text-center">Quantity</th>
            <th className="px-4 py-3 text-right">Total</th>
            <th className="px-4 py-3 text-right">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {cart.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-4 py-16 text-center text-zinc-400">
                Cart is currently empty. Scan or search items above to begin.
              </td>
            </tr>
          ) : (
            cart.map((item) => (
              <tr key={item.productId} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-850/30">
                <td className="px-4 py-3">
                  <div className="font-semibold text-zinc-900 dark:text-zinc-50">{item.productName}</div>
                  <div className="text-[10px] text-zinc-400 font-mono">Barcode: {item.barcode}</div>
                </td>
                <td className="px-4 py-3 text-right text-zinc-700 dark:text-zinc-200">
                  ₹{item.unitPrice.toLocaleString()}
                </td>
                <td className="px-4 py-3 text-center">
                  <div className="inline-flex items-center gap-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 p-1">
                    <button
                      onClick={() => onUpdateQty(item.productId, item.quantity - 1)}
                      className="px-1.5 py-0.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 rounded"
                    >
                      -
                    </button>
                    <span className="w-6 font-bold text-center">{item.quantity}</span>
                    <button
                      onClick={() => onUpdateQty(item.productId, item.quantity + 1)}
                      className="px-1.5 py-0.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 rounded"
                    >
                      +
                    </button>
                  </div>
                </td>
                <td className="px-4 py-3 text-right font-bold text-zinc-900 dark:text-zinc-50">
                  ₹{(item.unitPrice * item.quantity).toLocaleString()}
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => onRemove(item.productId)}
                    className="text-red-500 hover:text-red-650 text-xs font-semibold px-2 py-1 rounded hover:bg-red-50 dark:hover:bg-red-900/20"
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
