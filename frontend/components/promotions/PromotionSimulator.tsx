"use client";

import React, { useState, useEffect, useMemo } from "react";
import { fetchCustomers } from "@/lib/api/customers";
import { fetchProducts } from "@/lib/api/inventory";
import { Customer, Product } from "@/types/api";
import { formatCurrency } from "@/lib/utils/currency";
import { createPromotionEngine } from "@/lib/promotions/promotion-engine";
import { PromotionCartItem, PromotionCustomer, PromotionExecutionResult } from "@/lib/promotions/types";
import { SectionCard, StatCard, useToast } from "../ui";
import { Play, RotateCcw, ShoppingBag, User } from "lucide-react";

interface Props {
  tenantId: string;
}

export default function PromotionSimulator({ tenantId }: Props) {
  const { toast } = useToast();
  const engine = useMemo(() => createPromotionEngine(), []);

  // Backend Lists
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Selector inputs
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [useWallet, setUseWallet] = useState(false);
  const [cartItems, setCartItems] = useState<{ product: Product; quantity: number }[]>([]);

  // Simulation outputs
  const [result, setResult] = useState<PromotionExecutionResult | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const custs = await fetchCustomers();
        setCustomers(custs);
        const prods = await fetchProducts();
        setProducts(prods);
        if (custs.length > 0) setSelectedCustomerId(custs[0].id);
      } catch (e) {
        console.error("Failed to load simulator profiles", e);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const handleAddToCart = (product: Product) => {
    setCartItems((prev) => {
      const idx = prev.findIndex((item) => item.product.id === product.id);
      if (idx !== -1) {
        const clone = [...prev];
        clone[idx].quantity += 1;
        return clone;
      }
      return [...prev, { product, quantity: 1 }];
    });
    toast(`Added "${product.name}" to simulator cart`, "success");
  };

  const handleClearCart = () => {
    setCartItems([]);
    setResult(null);
    setCouponCode("");
    setUseWallet(false);
  };

  const handleSimulate = async () => {
    if (cartItems.length === 0) {
      toast("Please add at least one product to the simulator cart.", "warning");
      return;
    }

    const selectedCustomer = customers.find((c) => c.id === selectedCustomerId);
    if (!selectedCustomer) return;

    // Build Execution Context
    const promoCustomer: PromotionCustomer = {
      id: selectedCustomer.id,
      tenantId,
      loyaltyTier: selectedCustomer.is_active ? "gold" : "bronze", // simulated loyalty fallback
      walletBalance: 250, // mock wallet balance for simulation purposes
      segment: selectedCustomer.is_active ? "vip" : "regular",
      birthday: "1994-07-04",
    };

    const cart: PromotionCartItem[] = cartItems.map((item) => ({
      productId: item.product.id,
      quantity: item.quantity,
      unitPrice: item.product.price,
      categoryId: item.product.category || "General",
    }));

    try {
      const evaluation = await engine.simulateInvoice({
        customer: promoCustomer,
        cart,
        coupon: couponCode || undefined,
        useWallet,
        tenantId,
        date: new Date().toISOString(),
        isSimulation: true,
      });

      setResult(evaluation);
      toast("Invoice pricing simulation complete!", "success");
    } catch (e: any) {
      toast(e.message || "Simulation failed.", "error");
    }
  };

  if (loading) {
    return <div className="text-center p-12 text-zinc-400">Syncing sandbox dependencies...</div>;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Configuration column */}
      <div className="lg:col-span-2 space-y-6">
        <SectionCard title="1. Sandbox Configuration" icon={<User className="w-4 h-4" />}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-semibold">
            <div className="space-y-1">
              <label className="block text-[10px] font-black uppercase text-zinc-400">Select Customer Profile</label>
              <select
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 focus:outline-none"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.email || "No email"})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-[10px] font-black uppercase text-zinc-400">Coupon Token (Optional)</label>
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder="e.g. FEST20"
                className="w-full px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 focus:outline-none uppercase font-mono font-bold text-center"
              />
            </div>
          </div>

          <div className="pt-2">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-zinc-850">
              <input
                type="checkbox"
                checked={useWallet}
                onChange={(e) => setUseWallet(e.target.checked)}
                className="rounded border-zinc-350 text-indigo-650"
              />
              <span>Deduct available Wallet credits (Simulated: ₹250 limit)</span>
            </label>
          </div>
        </SectionCard>

        {/* Product selections */}
        <SectionCard title="2. Add items to Shopping Cart" icon={<ShoppingBag className="w-4 h-4" />}>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto pr-1">
            {products.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleAddToCart(p)}
                className="p-2 border rounded-xl text-left bg-zinc-50/10 hover:bg-zinc-100/50 text-[10px] truncate"
              >
                <span className="font-extrabold text-zinc-950 dark:text-zinc-50 block truncate">{p.name}</span>
                <span className="text-zinc-500 mt-1 block font-black">{formatCurrency(p.price)}</span>
              </button>
            ))}
          </div>
        </SectionCard>
      </div>

      {/* Cart & Receipt column */}
      <div className="space-y-6">
        <SectionCard
          title="Active Sandbox Cart"
          actions={
            <button onClick={handleClearCart} className="text-zinc-450 hover:text-zinc-650 flex items-center gap-1">
              <RotateCcw className="w-3.5 h-3.5" /> Clear
            </button>
          }
        >
          {cartItems.length > 0 ? (
            <div className="space-y-4 text-xs font-semibold">
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {cartItems.map((item) => (
                  <div key={item.product.id} className="flex justify-between items-center py-1.5 border-b border-zinc-100 dark:border-zinc-800">
                    <div>
                      <span className="font-extrabold text-zinc-900 dark:text-zinc-50 block truncate max-w-[150px]">{item.product.name}</span>
                      <span className="text-[10px] text-zinc-400">Qty: {item.quantity} × {formatCurrency(item.product.price)}</span>
                    </div>
                    <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
                      {formatCurrency(item.product.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={handleSimulate}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-zinc-950 dark:bg-zinc-800 text-white font-bold hover:bg-zinc-900"
                >
                  <Play className="w-4 h-4" /> Calculate Receipt
                </button>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-zinc-400">Cart is empty. Click catalog items above to test.</div>
          )}
        </SectionCard>

        {/* Receipt Trace Step Breakdown */}
        {result && (
          <SectionCard title="Applied Calculation Receipt">
            <div className="space-y-3.5 text-xs">
              <div className="space-y-2 border-b pb-3">
                {result.executionTrace.map((step, idx) => (
                  <div key={idx} className="flex justify-between font-semibold">
                    <span className="text-zinc-450">{step.step}</span>
                    <span className={step.change < 0 ? "text-rose-500 font-extrabold" : step.change > 0 ? "text-indigo-600 font-extrabold" : "text-zinc-900 dark:text-zinc-50 font-black"}>
                      {step.change === 0 ? formatCurrency(step.after) : step.change < 0 ? `-₹${Math.abs(step.change).toFixed(0)}` : `+₹${step.change.toFixed(0)}`}
                    </span>
                  </div>
                ))}
              </div>

              {/* Reward outcomes */}
              <div className="flex justify-between items-center text-xs font-bold text-zinc-900 border-b pb-3">
                <span className="text-zinc-500">Loyalty Points Earned</span>
                <span className="text-indigo-650 font-black">+{result.rewardPoints} pts</span>
              </div>

              <div className="flex justify-between items-center text-sm font-black text-zinc-950 dark:text-zinc-50 pt-1.5">
                <span>Final Payable</span>
                <span className="text-lg font-black text-zinc-900 dark:text-white">{formatCurrency(result.finalTotal)}</span>
              </div>
            </div>
          </SectionCard>
        )}
      </div>
    </div>
  );
}
