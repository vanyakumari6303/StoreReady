"use client";

import React, { useState, useEffect } from "react";
import { useToast, EmptyState } from "@/components/ui";
import { LocalPosRepository } from "@/lib/pos/pos-repository";
import { createPosEngine } from "@/lib/pos/pos-engine";
import { runPosBenchmark, type PosBenchmarkReport } from "@/lib/pos/engine/benchmark";
import type { PosCartItem, PosSession, ReceiptData, PaymentRequest, PosTransactionContext } from "@/lib/pos/types";
import { Product, Customer } from "@/types/api";

import PosLayout from "@/components/pos/PosLayout";
import ProductSearch from "@/components/pos/ProductSearch";
import BarcodeScanner from "@/components/pos/BarcodeScanner";
import CartTable from "@/components/pos/CartTable";
import CartSummary from "@/components/pos/CartSummary";
import CustomerSelector from "@/components/pos/CustomerSelector";
import PaymentPanel from "@/components/pos/PaymentPanel";
import ReceiptPreview from "@/components/pos/ReceiptPreview";

// Mock products database for billing simulation
const mockProducts: Product[] = [
  { id: "p1", name: "Premium Basmati Rice", price: 120, stock_quantity: 45, category: "Grains", tenant_id: "default", is_active: true, created_at: "" },
  { id: "p2", name: "Organic Sunflower Oil 1L", price: 180, stock_quantity: 30, category: "Oils", tenant_id: "default", is_active: true, created_at: "" },
  { id: "p3", name: "Farm Fresh Milk 500ml", price: 32, stock_quantity: 100, category: "Dairy", tenant_id: "default", is_active: true, created_at: "" },
  { id: "p4", name: "Red Label Tea 250g", price: 95, stock_quantity: 50, category: "Beverages", tenant_id: "default", is_active: true, created_at: "" },
  { id: "p5", name: "Tata Salt 1kg", price: 25, stock_quantity: 200, category: "Spices", tenant_id: "default", is_active: true, created_at: "" },
];

const repository = new LocalPosRepository();
const posEngine = createPosEngine({ repository });

export default function PosCheckoutPage() {
  const { toast } = useToast();
  const [session, setSession] = useState<PosSession | null>(null);
  const [cart, setCart] = useState<PosCartItem[]>([]);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [walletToggled, setWalletToggled] = useState(false);
  const [loyaltyToggled, setLoyaltyToggled] = useState(false);
  
  // Dialog previews
  const [activeReceipt, setActiveReceipt] = useState<ReceiptData | null>(null);
  const [benchStats, setBenchStats] = useState<PosBenchmarkReport | null>(null);

  const tenantId = typeof window !== "undefined" ? localStorage.getItem("auth_tenant") || "default" : "default";

  useEffect(() => {
    loadSession();
  }, []);

  async function loadSession() {
    const active = await repository.getActiveSession(tenantId, "cashier_01");
    setSession(active);
  }

  function handleProductSelect(prod: Product) {
    const existing = cart.find((item) => item.productId === prod.id);
    if (existing) {
      handleUpdateQty(prod.id, existing.quantity + 1);
    } else {
      const cartItem: PosCartItem = {
        productId: prod.id,
        barcode: `BAR_${prod.id.toUpperCase()}`,
        productName: prod.name,
        quantity: 1,
        unitPrice: prod.price,
        discount: 0,
        tax: 0,
        subtotal: prod.price,
      };
      setCart([...cart, cartItem]);
      toast(`Added ${prod.name} to cart.`, "success");
    }
  }

  function handleBarcodeScan(barcode: string) {
    const matched = mockProducts.find((p) => `BAR_${p.id.toUpperCase()}` === barcode || p.id === barcode);
    if (matched) {
      handleProductSelect(matched);
    } else {
      toast("Invalid barcode or SKU matches.", "error");
    }
  }

  function handleUpdateQty(productId: string, qty: number) {
    if (qty <= 0) {
      handleRemoveItem(productId);
      return;
    }
    const matchedProduct = mockProducts.find(p => p.id === productId);
    if (matchedProduct && matchedProduct.stock_quantity < qty) {
      toast(`Insufficient stock! Only ${matchedProduct.stock_quantity} available.`, "warning");
      return;
    }
    setCart(
      cart.map((item) =>
        item.productId === productId
          ? { ...item, quantity: qty, subtotal: item.unitPrice * qty }
          : item
      )
    );
  }

  function handleRemoveItem(productId: string) {
    setCart(cart.filter((item) => item.productId !== productId));
    toast("Item removed from cart.", "success");
  }

  async function handleCheckout(payments: PaymentRequest[]) {
    if (!session) return;
    try {
      const context: PosTransactionContext = {
        tenantId,
        transactionId: `tx_${Date.now()}`,
        processingId: `proc_${Date.now()}`,
        session,
        customer: customer ? { id: customer.id, name: customer.name, walletBalance: 250, loyaltyPoints: 120 } : undefined,
        cart,
        payments,
        useWallet: walletToggled,
        useLoyalty: loyaltyToggled,
        status: "building_cart",
        checkoutMode: "POS",
        isOffline: false,
        date: new Date().toISOString(),
      };

      const result = await posEngine.checkout(context);
      if (result.success) {
        toast("Checkout transaction completed successfully.", "success");
        
        // Update cashier totals
        const updatedSession = {
          ...session,
          salesCount: session.salesCount + 1,
          totalSales: session.totalSales + result.finalTotal,
        };
        await repository.saveSession(tenantId, updatedSession);
        setSession(updatedSession);

        // Open Receipt preview
        const receiptPayload: ReceiptData = {
          receiptNumber: result.receiptNumber,
          invoiceNumber: result.invoiceNumber,
          tenantId,
          cashierName: session.cashierName,
          date: new Date().toISOString(),
          items: cart.map(i => ({ productName: i.productName, quantity: i.quantity, unitPrice: i.unitPrice, subtotal: i.subtotal })),
          subtotal: result.subtotal,
          discount: result.discountAmount,
          tax: result.taxAmount,
          total: result.finalTotal,
          payments: result.paymentDetails,
          changeDue: result.changeDue,
        };
        setActiveReceipt(receiptPayload);

        // Reset cart states
        setCart([]);
        setCustomer(null);
        setWalletToggled(false);
        setLoyaltyToggled(false);
      } else {
        toast(result.errors[0] || "Checkout processing error.", "error");
      }
    } catch {
      toast("An error occurred during checkout processing.", "error");
    }
  }

  function handleRunBenchmark() {
    if (!session || cart.length === 0) {
      toast("Add items to cart to run latency benchmark profiling.", "warning");
      return;
    }
    const context: PosTransactionContext = {
      tenantId,
      transactionId: "bench_tx",
      processingId: "bench_proc",
      session,
      cart,
      payments: [{ method: "cash", amount: cart.reduce((s, i) => s + i.subtotal, 0) }],
      useWallet: false,
      useLoyalty: false,
      status: "building_cart",
      checkoutMode: "POS",
      isOffline: false,
      date: new Date().toISOString(),
    };

    const report = runPosBenchmark(500, context);
    setBenchStats(report);
    toast("POS simulated profiling completed.", "success");
  }

  if (!session) {
    return (
      <div className="p-6">
        <EmptyState
          title="Terminal Session Closed"
          description="You must open a cashier shift register session from the POS Dashboard before using checkout billing."
          icon="🔒"
        />
      </div>
    );
  }

  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  return (
    <PosLayout>
      <div className="flex-1 grid grid-cols-12 overflow-hidden bg-zinc-50 dark:bg-zinc-950 font-sans">
        {/* Left Side: Product selection & Cart Table */}
        <div className="col-span-8 p-6 flex flex-col space-y-4 overflow-y-auto max-h-[85vh]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <ProductSearch onSelect={handleProductSelect} productsList={mockProducts} />
            <BarcodeScanner onScan={handleBarcodeScan} />
          </div>

          <CartTable cart={cart} onUpdateQty={handleUpdateQty} onRemove={handleRemoveItem} />

          {cart.length > 0 && (
            <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex justify-between items-center text-xs">
              <span className="text-zinc-500 font-medium">Verify performance latencies of this cart state (500 iterations):</span>
              <button
                onClick={handleRunBenchmark}
                className="px-3 py-1.5 rounded-lg bg-zinc-150 hover:bg-zinc-200 dark:bg-zinc-800 text-zinc-650 dark:text-zinc-350 font-bold"
              >
                Run Latency Profiling
              </button>
            </div>
          )}

          {benchStats && (
            <div className="p-4 bg-indigo-50/40 dark:bg-indigo-950/10 border border-indigo-150 dark:border-indigo-900 rounded-xl grid grid-cols-2 md:grid-cols-4 gap-3 text-[11px] text-zinc-650 dark:text-zinc-300">
              <div>Total Profiling Duration: <strong className="text-zinc-850 dark:text-zinc-100">{benchStats.totalDurationMs}ms</strong></div>
              <div>Checkout step latency: <strong className="text-zinc-850 dark:text-zinc-100">{benchStats.checkoutDurationMs}ms</strong></div>
              <div>Receipt strategy time: <strong className="text-zinc-850 dark:text-zinc-100">{benchStats.receiptDurationMs}ms</strong></div>
              <div>Average checkout run: <strong className="text-indigo-650 dark:text-indigo-400 font-extrabold">{benchStats.averageLatencyMs}ms</strong></div>
            </div>
          )}
        </div>

        {/* Right Side: Billing Context & Actions */}
        <div className="col-span-4 border-l border-zinc-200 dark:border-zinc-800 p-6 bg-white dark:bg-zinc-900/40 flex flex-col space-y-4 overflow-y-auto max-h-[85vh]">
          <CustomerSelector onSelect={setCustomer} selectedCustomer={customer} />
          <CartSummary
            cart={cart}
            walletToggled={walletToggled}
            loyaltyToggled={loyaltyToggled}
            onToggleWallet={() => setWalletToggled(!walletToggled)}
            onToggleLoyalty={() => setLoyaltyToggled(!loyaltyToggled)}
            customer={customer ? { name: customer.name, walletBalance: 250, loyaltyPoints: 120 } : undefined}
          />
          <PaymentPanel
            totalDue={Math.max(0, subtotal - (walletToggled ? 250 : 0))}
            onCheckout={handleCheckout}
            walletBalance={customer ? 250 : 0}
          />
        </div>
      </div>

      {activeReceipt && (
        <ReceiptPreview receipt={activeReceipt} onClose={() => setActiveReceipt(null)} />
      )}
    </PosLayout>
  );
}
