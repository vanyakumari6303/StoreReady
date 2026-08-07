"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Mail, Key, User, ShoppingBag, ArrowRight } from "lucide-react";
import { registerCustomer } from "@/lib/api/storefront";
import LoadingSpinner from "@/components/LoadingSpinner";
import { storeCustomerSession } from "@/lib/auth/auth";

export default function StorefrontRegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    setLoading(true); // FIXED: set loading to true when submit starts
    try {
      const data = await registerCustomer({
        email,
        password,
        full_name: fullName
      });
      
      // Save customer session using isolated customer session helper
      storeCustomerSession(data.access_token, data.refresh_token || "", data.tenant_id, data.customer_id);

      router.push("/store");
      router.refresh();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Registration failed. Try a different email.");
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
          <h1 className="text-2xl font-extrabold text-[#1E1E1E] tracking-tight">Create Customer Account</h1>
          <p className="text-sm text-[#5F6368] font-normal mt-1">
            Register to track orders, save wishlists, and manage your shipping address
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-[#FDF2F2] border border-[#E5484D]/30 text-[#E5484D] text-xs font-semibold rounded-2xl text-center leading-relaxed">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs text-[#5F6368] font-bold uppercase tracking-wider block">Full Name</label>
          <div className="relative">
            <input 
              type="text" 
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="John Doe"
              className="w-full bg-[#F7F9F7] border border-[#E4E8E3] rounded-xl py-2.5 pl-10 pr-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32] transition-all"
            />
            <User className="absolute left-3.5 top-3.5 w-4 h-4 text-zinc-400" />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs text-[#5F6368] font-bold uppercase tracking-wider block">Email Address</label>
          <div className="relative">
            <input 
              type="email" 
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="john@example.com"
              className="w-full bg-[#F7F9F7] border border-[#E4E8E3] rounded-xl py-2.5 pl-10 pr-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32] transition-all"
            />
            <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-zinc-400" />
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
              placeholder="Min 6 characters"
              className="w-full bg-[#F7F9F7] border border-[#E4E8E3] rounded-xl py-2.5 pl-10 pr-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32] transition-all"
            />
            <Key className="absolute left-3.5 top-3.5 w-4 h-4 text-zinc-400" />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#345C32] hover:bg-[#284926] active:scale-[0.99] text-white font-bold rounded-xl text-sm shadow-md transition-all disabled:opacity-60 cursor-pointer"
        >
          {loading ? <LoadingSpinner size="sm" /> : (
            <>
              Register & Start Shopping <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      {/* Customer Footer */}
      <div className="text-center pt-3 border-t border-[#E4E8E3] text-xs font-semibold text-[#5F6368] space-y-1">
        <p>
          Already registered?{" "}
          <Link href="/store/login" className="text-[#345C32] hover:underline font-bold">
            Customer Sign In →
          </Link>
        </p>
      </div>
    </div>
  );
}
