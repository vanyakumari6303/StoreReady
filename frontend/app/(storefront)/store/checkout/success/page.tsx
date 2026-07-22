"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle, Package, ArrowRight } from "lucide-react";
import LoadingSpinner from "@/components/LoadingSpinner";

function SuccessContent() {
  const searchParams = useSearchParams();
  const orderNumber = searchParams.get("order_number") || "SO-UNKNOWN";

  return (
    <div className="max-w-md mx-auto my-12 bg-white border border-zinc-200 p-8 rounded-3xl shadow-sm text-center space-y-6">
      <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto animate-bounce">
        <CheckCircle className="w-10 h-10" />
      </div>

      <div className="space-y-2">
        <h3 className="text-2xl font-black text-zinc-950">Order Placed Successfully!</h3>
        <p className="text-sm text-zinc-550 leading-relaxed">
          Thank you for shopping with us. Your payment has been verified, and we are processing your shipment.
        </p>
      </div>

      <div className="bg-zinc-50 border border-zinc-200 p-4 rounded-2xl">
        <span className="text-[10px] text-zinc-400 font-black uppercase tracking-wider block">Order ID Number</span>
        <span className="font-mono font-black text-sm text-zinc-800">{orderNumber}</span>
      </div>

      <div className="pt-4 flex flex-col gap-2">
        <Link 
          href="/store/account"
          className="inline-flex items-center justify-center gap-1.5 px-6 py-3 bg-primary text-white font-extrabold rounded-xl text-sm shadow-md"
        >
          Track My Order <Package className="w-4 h-4" />
        </Link>
        <Link 
          href="/store/products"
          className="inline-flex items-center justify-center gap-1.5 px-6 py-3 border border-zinc-200 text-zinc-700 hover:bg-zinc-50 font-bold rounded-xl text-sm"
        >
          Continue Shopping <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-[300px]">
        <LoadingSpinner size="lg" />
      </div>
    }>
      <SuccessContent />
    </Suspense>
  );
}
