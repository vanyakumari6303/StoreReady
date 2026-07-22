"use client";

import React, { useState, useEffect } from "react";
import type { PaymentRequest } from "@/lib/pos/types";

interface Props {
  totalDue: number;
  onCheckout: (payments: PaymentRequest[]) => void;
  walletBalance?: number;
  salesOrderId?: string;
}

export default function PaymentPanel({ totalDue, onCheckout, walletBalance = 0, salesOrderId }: Props) {
  const [method, setMethod] = useState<PaymentRequest["method"]>("cash");
  const [cashReceived, setCashReceived] = useState(totalDue);
  const [cardRef, setCardRef] = useState("");
  const [upiRef, setUpiRef] = useState("");
  const [razorpayLoading, setRazorpayLoading] = useState(false);
  const [razorpayOrder, setRazorpayOrder] = useState<{ orderId: string; keyId: string; amount: number } | null>(null);

  useEffect(() => {
    if (method === "razorpay" && salesOrderId && !razorpayOrder) {
      createRazorpayOrder(salesOrderId);
    }
  }, [method, salesOrderId]);

  async function createRazorpayOrder(orderId: string) {
    setRazorpayLoading(true);
    try {
      const { createPaymentOrder } = await import("@/lib/api/payments");
      const response = await createPaymentOrder(orderId);
      setRazorpayOrder({
        orderId: response.provider_order_id,
        keyId: response.raw_response.key_id,
        amount: response.raw_response.amount,
      });
    } catch (error) {
      console.error("Failed to create Razorpay order:", error);
      alert("Failed to initialize Razorpay payment. Please try again.");
      setMethod("cash");
    } finally {
      setRazorpayLoading(false);
    }
  }

  function handleRazorpayCheckout() {
    if (!razorpayOrder || !salesOrderId) return;

    // Load Razorpay script dynamically
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => {
      const options = {
        key: razorpayOrder.keyId,
        amount: razorpayOrder.amount,
        currency: "INR",
        name: "StoreReady POS",
        description: `Order #${salesOrderId.slice(0, 8)}`,
        order_id: razorpayOrder.orderId,
        handler: async function (response: any) {
          try {
            // Verify payment on backend
            const { verifyPayment } = await import("@/lib/api/payments");
            await verifyPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            
            // Trigger checkout with razorpay payment reference
            onCheckout([{
              method: "razorpay",
              amount: totalDue,
              transactionReference: response.razorpay_payment_id,
            }]);
          } catch (error) {
            console.error("Payment verification failed:", error);
            alert("Payment verification failed. Please contact support.");
          }
        },
        prefill: {
          name: "Customer",
          email: "customer@example.com",
          contact: "9999999999",
        },
        theme: {
          color: "#4f46e5",
        },
        modal: {
          ondismiss: function () {
            console.log("Razorpay checkout dismissed");
          },
        },
      };
      const rzp = new (window as any).Razorpay(options);
      rzp.open();
    };
    document.body.appendChild(script);
  }

  function handleTriggerCheckout() {
    if (method === "razorpay") {
      handleRazorpayCheckout();
      return;
    }

    const payments: PaymentRequest[] = [];

    if (method === "cash") {
      payments.push({ method: "cash", amount: cashReceived });
    } else if (method === "card") {
      payments.push({ method: "card", amount: totalDue, transactionReference: cardRef });
    } else if (method === "upi") {
      payments.push({ method: "upi", amount: totalDue, transactionReference: upiRef });
    } else if (method === "wallet") {
      payments.push({ method: "wallet", amount: totalDue });
    }

    onCheckout(payments);
  }

  const paymentOptions: { code: PaymentRequest["method"]; label: string; icon: string }[] = [
    { code: "cash", label: "Cash Payment", icon: "💵" },
    { code: "card", label: "Credit Card", icon: "💳" },
    { code: "upi", label: "UPI Scan & Pay", icon: "📱" },
    { code: "wallet", label: "Wallet Credit", icon: "🪙" },
    { code: "razorpay", label: "Razorpay (UPI/Card/Netbanking)", icon: "🔷" },
  ];

  return (
    <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4 font-sans">
      <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-100 dark:border-zinc-800 pb-2">
        Payment Gateway Method
      </h3>

      {/* Selector Grid */}
      <div className="grid grid-cols-2 gap-2">
        {paymentOptions.map((opt) => (
          <button
            key={opt.code}
            onClick={() => setMethod(opt.code)}
            className={`p-3 rounded-xl border text-sm font-bold flex flex-col items-center justify-center gap-1 transition-all ${
              method === opt.code
                ? "border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/20 text-indigo-650 dark:text-indigo-400"
                : "border-zinc-200 dark:border-zinc-850 hover:bg-zinc-50 dark:hover:bg-zinc-850/20 text-zinc-650 dark:text-zinc-350"
            }`}
          >
            <span className="text-lg">{opt.icon}</span>
            <span>{opt.label}</span>
          </button>
        ))}
      </div>

      {/* Contextual form inputs */}
      <div className="bg-zinc-50 dark:bg-zinc-850/20 rounded-xl p-4 text-sm">
        {method === "cash" && (
          <div className="space-y-2">
            <label className="text-xs text-zinc-500 font-semibold block">Cash Received (₹)</label>
            <input
              type="number"
              value={cashReceived}
              onChange={(e) => setCashReceived(parseFloat(e.target.value) || 0)}
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm font-bold focus:outline-none"
            />
            {cashReceived > totalDue && (
              <div className="text-xs text-emerald-600 font-medium">
                Change due: ₹{(cashReceived - totalDue).toLocaleString()}
              </div>
            )}
          </div>
        )}

        {method === "card" && (
          <div className="space-y-2">
            <label className="text-xs text-zinc-500 block">Card Transaction Reference</label>
            <input
              type="text"
              placeholder="Enter batch/txn ID..."
              value={cardRef}
              onChange={(e) => setCardRef(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm"
            />
          </div>
        )}

        {method === "upi" && (
          <div className="space-y-2">
            <label className="text-xs text-zinc-500 block">UPI Transaction Reference / UTR</label>
            <input
              type="text"
              placeholder="Enter UTR reference..."
              value={upiRef}
              onChange={(e) => setUpiRef(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm"
            />
          </div>
        )}

        {method === "wallet" && (
          <div className="space-y-1">
            <div className="text-xs text-zinc-500">Deducting from customer wallet credit.</div>
            <div className="font-semibold text-zinc-700 dark:text-zinc-300">Available: ₹{walletBalance}</div>
          </div>
        )}

        {method === "razorpay" && (
          <div className="space-y-2">
            <div className="text-xs text-zinc-500">
              {razorpayLoading ? (
                "Initializing Razorpay..."
              ) : (
                "Secure payment via UPI, Card, Netbanking, or Wallet"
              )}
            </div>
            {razorpayOrder && !razorpayLoading && (
              <div className="text-xs text-zinc-600 dark:text-zinc-400 font-mono">
                Order ID: {razorpayOrder.orderId} | Amount: ₹{(razorpayOrder.amount / 100).toFixed(2)}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Pay trigger */}
      <button
        onClick={handleTriggerCheckout}
        disabled={totalDue <= 0 || razorpayLoading}
        className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm tracking-wide transition-all disabled:opacity-50"
      >
        {razorpayLoading ? "Initializing Payment..." : method === "razorpay" ? "Pay with Razorpay (F9)" : "Complete Order (F9)"}
      </button>
    </div>
  );
}
