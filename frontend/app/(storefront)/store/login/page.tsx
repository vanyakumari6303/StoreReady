"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Mail, Key, ShoppingBag, ArrowRight, Phone } from "lucide-react";
import { loginCustomer } from "@/lib/api/storefront";
import LoadingSpinner from "@/components/LoadingSpinner";
import { storeCustomerSession } from "@/lib/auth/auth";
import StorefrontGoogleLoginButton from "@/components/auth/StorefrontGoogleLoginButton";
import PhoneLogin from "@/components/auth/PhoneLogin";

type CustomerAuthTab = "email" | "phone";

export default function StorefrontLoginPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<CustomerAuthTab>("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const data = await loginCustomer({ email, password });
      
      // Save customer auth details using isolated customer session helper
      storeCustomerSession(data.access_token, data.refresh_token || "", data.tenant_id, data.customer_id);
      
      // Sync local guest cart after customer login
      const guestCart = JSON.parse(localStorage.getItem("storeready_storefront_cart_v1") || "[]");
      if (guestCart.length > 0) {
        const { mergeCart } = await import("@/lib/api/storefront");
        await mergeCart(guestCart.map((i: any) => ({ product_id: i.productId, quantity: i.quantity })));
        localStorage.removeItem("storeready_storefront_cart_v1");
      }

      router.push("/store");
      router.refresh();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Invalid email or password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto my-12 bg-white border border-[#E4E8E3] p-8 sm:p-10 rounded-3xl shadow-sm space-y-6">
      {/* Header */}
      <div className="text-center space-y-3">
        <div className="w-12 h-12 bg-[#EBFBF6] text-[#345C32] rounded-2xl flex items-center justify-center mx-auto shadow-sm border border-[#A7F0DD]">
          <ShoppingBag className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold text-[#1E1E1E] tracking-tight">Customer Sign In</h1>
          <p className="text-sm text-[#5F6368] font-normal mt-1">
            Access your orders, saved wishlist, and quick checkout
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-[#FDF2F2] border border-[#E5484D]/30 text-[#E5484D] text-xs font-semibold rounded-2xl text-center leading-relaxed">
          {error}
        </div>
      )}

      {/* Auth Tab Selector */}
      <div className="grid grid-cols-2 gap-2 p-1.5 bg-[#F7F9F7] border border-[#E4E8E3] rounded-2xl">
        <button
          type="button"
          onClick={() => setActiveTab("email")}
          className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
            activeTab === "email"
              ? "bg-[#345C32] text-white shadow-sm"
              : "text-[#5F6368] hover:text-[#1E1E1E] hover:bg-white"
          }`}
        >
          <Mail className="w-3.5 h-3.5" />
          <span>Email Sign In</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("phone")}
          className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
            activeTab === "phone"
              ? "bg-[#345C32] text-white shadow-sm"
              : "text-[#5F6368] hover:text-[#1E1E1E] hover:bg-white"
          }`}
        >
          <Phone className="w-3.5 h-3.5 text-[#9CAC54]" />
          <span>Phone OTP</span>
        </button>
      </div>

      {activeTab === "email" && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs text-[#5F6368] font-bold uppercase tracking-wider block">Email Address</label>
            <div className="relative">
              <input 
                type="email" 
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="shopper@example.com"
                className="w-full bg-[#F7F9F7] border border-[#E4E8E3] rounded-xl py-2.5 pl-10 pr-4 text-sm font-medium text-[#1E1E1E] focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/40 focus:border-[#345C32] transition-all"
              />
              <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-[#9AA0A6]" />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-[#5F6368] font-bold uppercase tracking-wider block">Password</label>
            <div className="relative">
              <input 
                type="password" 
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-[#F7F9F7] border border-[#E4E8E3] rounded-xl py-2.5 pl-10 pr-4 text-sm font-medium text-[#1E1E1E] focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/40 focus:border-[#345C32] transition-all"
              />
              <Key className="absolute left-3.5 top-3.5 w-4 h-4 text-[#9AA0A6]" />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#345C32] hover:bg-[#284926] active:scale-[0.99] text-white font-bold rounded-xl text-sm shadow-sm transition-all disabled:opacity-60"
          >
            {loading ? <LoadingSpinner size="sm" /> : (
              <>
                Sign In to Shop <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      )}

      {activeTab === "phone" && (
        <div className="p-4 rounded-2xl bg-[#F7F9F7] border border-[#E4E8E3]">
          <PhoneLogin onSuccess={() => { router.push("/store"); router.refresh(); }} />
        </div>
      )}

      {/* Social Single Sign On */}
      <div className="space-y-4 pt-2 border-t border-[#E4E8E3]">
        <div className="text-center">
          <span className="text-xs text-[#5F6368] font-bold uppercase tracking-wider">Or Single Sign-On</span>
        </div>
        <StorefrontGoogleLoginButton onSuccess={() => { router.push("/store"); router.refresh(); }} />
      </div>

      {/* Customer Footer */}
      <div className="text-center pt-3 border-t border-[#E4E8E3] text-xs font-semibold text-[#5F6368] space-y-1">
        <p>
          New shopper?{" "}
          <Link href="/store/register" className="text-[#345C32] hover:underline font-bold">
            Create Customer Account →
          </Link>
        </p>
      </div>
    </div>
  );
}
