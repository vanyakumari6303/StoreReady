"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, User, Mail, Key, Tag, AlertCircle, Rocket, Store, CheckCircle2 } from "lucide-react";
import axios from "axios";
import { AUTH_API_URL_KEY, storeAdminSession } from "@/lib/auth/auth";
import LoadingSpinner from "@/components/LoadingSpinner";

// Standalone axios instance for onboarding — no interceptors, no auto-headers
const getOnboardingClient = () => {
  let baseURL = "/api/v1";
  if (typeof window !== "undefined") {
    const savedUrl = localStorage.getItem(AUTH_API_URL_KEY);
    if (savedUrl) {
      if (savedUrl.includes("localhost:8000") || savedUrl.includes("127.0.0.1:8000")) {
        baseURL = "/api/v1";
      } else {
        baseURL = savedUrl;
      }
    }
  }
  return axios.create({ baseURL });
};

const CATEGORIES = [
  { value: "food", label: "🍕 Food & Beverage" },
  { value: "fashion", label: "👗 Fashion & Apparel" },
  { value: "electronics", label: "💻 Electronics" },
  { value: "beauty", label: "💄 Beauty & Cosmetics" },
  { value: "home", label: "🏠 Home & Living" },
  { value: "sports", label: "⚽ Sports & Fitness" },
  { value: "other", label: "📦 Other" },
];

interface OnboardingResponse {
  tenant_id: string;
  tenant_slug: string;
  owner_user_id: string;
  access_token: string;
  refresh_token?: string;
  token_type: string;
}

export default function RegisterBusinessPage() {
  const router = useRouter();

  const [businessName, setBusinessName] = useState("");
  const [category, setCategory] = useState("other");
  const [ownerName, setOwnerName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validatePassword = (pwd: string): string | null => {
    if (pwd.length < 8) return "Password must be at least 8 characters.";
    if (!/[A-Z]/.test(pwd)) return "Password must contain at least one uppercase letter.";
    if (!/[a-z]/.test(pwd)) return "Password must contain at least one lowercase letter.";
    if (!/\d/.test(pwd)) return "Password must contain at least one digit.";
    return null;
  };

  const handlePasswordChange = (val: string) => {
    setPassword(val);
    if (val.length > 0 && val.length < 8) {
      setError("Password must be at least 8 characters.");
    } else if (error === "Password must be at least 8 characters.") {
      setError(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (!businessName.trim() || !ownerName.trim() || !email.trim()) {
      setError("Please fill out all required fields.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const onboardingClient = getOnboardingClient();
      const response = await onboardingClient.post<OnboardingResponse>(
        "/onboarding/create-tenant",
        {
          business_name: businessName.trim(),
          category,
          owner_name: ownerName.trim(),
          owner_email: email.trim().toLowerCase(),
          owner_password: password,
        }
      );

      const result = response.data;
      storeAdminSession(result.access_token, result.refresh_token || "", result.tenant_id);
      localStorage.setItem("onboard_category", category);

      window.location.href = "/setup-store";
    } catch (err) {
      console.error(err);
      const errorData = err as {
        response?: { data?: { message?: string; detail?: string } };
        message?: string;
      };
      setError(
        errorData.response?.data?.message ||
        errorData.response?.data?.detail ||
        errorData.message ||
        "Onboarding failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col justify-center items-center p-4 selection:bg-[#A7F0DD] selection:text-[#345C32]"
      style={{ background: "linear-gradient(135deg, #182A17 0%, #345C32 50%, #182A17 100%)" }}
    >
      {/* Brand */}
      <div className="mb-8 text-center">
        <div className="inline-flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-[#345C32] shadow-lg shadow-[#345C32]/40">
            <Store className="w-6 h-6 text-white" />
          </div>
          <span className="text-2xl font-black text-white tracking-tight">StoreReady</span>
        </div>
        <p className="text-[#A7F0DD] text-sm mt-2 font-medium">Merchant Business Registration</p>
      </div>

      <div className="w-full max-w-lg bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-black text-white tracking-tight">Create Your Business</h1>
          <p className="text-emerald-100 text-sm font-medium">Launch your online store & merchant account in seconds</p>
        </div>

        {error && (
          <div data-testid="onboard-error-alert" className="p-4 rounded-2xl flex items-start gap-3 bg-rose-500/10 border border-rose-500/20" role="alert" aria-live="polite">
            <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0 text-rose-400" />
            <p className="text-xs font-semibold text-rose-200">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {/* Business Name */}
          <div className="space-y-1.5">
            <label htmlFor="onboard-business-name" className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Business Name
            </label>
            <div className="relative">
              <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                id="onboard-business-name"
                data-testid="onboard-business-name"
                type="text"
                placeholder="e.g. Apex Electronics & Apparel"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-medium text-white placeholder-white/30 bg-white/5 border-white/10 focus:border-[#345C32] focus:ring-2 focus:ring-[#A7F0DD]/30 outline-none transition-all"
              />
            </div>
          </div>

          {/* Category */}
          <div className="space-y-1.5">
            <label htmlFor="onboard-category" className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Primary Business Category
            </label>
            <div className="relative">
              <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <select
                id="onboard-category"
                data-testid="onboard-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-medium text-white bg-[#182A17] border-white/10 focus:border-[#345C32] focus:ring-2 focus:ring-[#A7F0DD]/30 outline-none transition-all cursor-pointer"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value} className="bg-[#182A17] text-white">
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Owner Name */}
          <div className="space-y-1.5">
            <label htmlFor="onboard-owner-name" className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Owner Full Name
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                id="onboard-owner-name"
                data-testid="onboard-owner-name"
                type="text"
                placeholder="Jane Doe"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-medium text-white placeholder-white/30 bg-white/5 border-white/10 focus:border-[#345C32] focus:ring-2 focus:ring-[#A7F0DD]/30 outline-none transition-all"
              />
            </div>
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <label htmlFor="onboard-email" className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Owner Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                id="onboard-email"
                data-testid="onboard-email"
                type="email"
                placeholder="jane@apexstore.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-medium text-white placeholder-white/30 bg-white/5 border-white/10 focus:border-[#345C32] focus:ring-2 focus:ring-[#A7F0DD]/30 outline-none transition-all"
              />
            </div>
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <label htmlFor="onboard-password" className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Account Password
            </label>
            <div className="relative">
              <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                id="onboard-password"
                data-testid="onboard-password"
                type="password"
                placeholder="Min 8 chars, 1 upper, 1 lower, 1 digit"
                value={password}
                onChange={(e) => handlePasswordChange(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-medium text-white placeholder-white/30 bg-white/5 border-white/10 focus:border-[#345C32] focus:ring-2 focus:ring-[#A7F0DD]/30 outline-none transition-all"
              />
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            data-testid="onboard-submit-btn"
            disabled={loading}
            className="w-full py-3 px-4 bg-[#345C32] hover:bg-[#284926] active:scale-[0.99] text-white font-bold text-sm rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
          >
            {loading ? (
              <LoadingSpinner size="sm" className="text-current" />
            ) : (
              <>
                <Rocket className="w-4 h-4" />
                Launch My Store & Business
              </>
            )}
          </button>
        </form>

        {/* Footer */}
        <div className="text-center pt-2 border-t border-white/10 space-y-2">
          <p className="text-xs text-white/40 font-medium">
            Already have a registered business?{" "}
            <button
              onClick={() => router.push("/login")}
              className="text-indigo-300 font-bold hover:text-white underline underline-offset-2 transition-colors"
            >
              Sign In to Merchant Dashboard →
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
