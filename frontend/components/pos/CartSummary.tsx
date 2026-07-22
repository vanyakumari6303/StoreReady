"use client";

import React from "react";
import type { PosCartItem } from "@/lib/pos/types";
import { calculateRawSubtotal } from "@/lib/pos/engine/calculator";
import { defaultTaxProvider } from "@/lib/pos/engine/tax";

interface Props {
  cart: PosCartItem[];
  walletToggled: boolean;
  loyaltyToggled: boolean;
  onToggleWallet: () => void;
  onToggleLoyalty: () => void;
  customer?: { name: string; walletBalance?: number; loyaltyPoints?: number };
}

export default function CartSummary({
  cart,
  walletToggled,
  loyaltyToggled,
  onToggleWallet,
  onToggleLoyalty,
  customer,
}: Props) {
  const subtotal = calculateRawSubtotal(cart);
  const discount = cart.reduce((sum, item) => sum + (item.discount || 0), 0);
  const taxable = Math.max(0, subtotal - discount);
  const tax = defaultTaxProvider.calculateTax(taxable, 18);
  const total = taxable + tax;

  return (
    <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4 font-sans">
      <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-100 dark:border-zinc-800 pb-2">
        Bill Summary
      </h3>

      <div className="space-y-2 text-sm text-zinc-650 dark:text-zinc-300">
        <div className="flex justify-between">
          <span>Basket Subtotal</span>
          <span className="font-semibold text-zinc-800 dark:text-zinc-100">₹{subtotal.toLocaleString()}</span>
        </div>
        {discount > 0 && (
          <div className="flex justify-between">
            <span>Discounts Applied</span>
            <span className="font-semibold text-emerald-600">-₹{discount.toLocaleString()}</span>
          </div>
        )}
        <div className="flex justify-between">
          <span>GST (18%)</span>
          <span className="font-semibold text-zinc-800 dark:text-zinc-100">₹{tax.toLocaleString()}</span>
        </div>

        {/* Loyalty & Wallet check triggers */}
        {customer && (
          <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={walletToggled}
                onChange={onToggleWallet}
                className="rounded"
              />
              <span className="text-xs">
                Use Wallet Credit (Balance: ₹{customer.walletBalance || 0})
              </span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={loyaltyToggled}
                onChange={onToggleLoyalty}
                className="rounded"
              />
              <span className="text-xs">
                Redeem Loyalty Points (Available: {customer.loyaltyPoints || 0})
              </span>
            </label>
          </div>
        )}

        <div className="flex justify-between border-t border-zinc-200 dark:border-zinc-800 pt-3 mt-2">
          <span className="font-extrabold text-zinc-900 dark:text-zinc-50 text-base">Net Amount Due</span>
          <span className="font-extrabold text-lg text-indigo-600 dark:text-indigo-400">
            ₹{total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </span>
        </div>
      </div>
    </div>
  );
}
