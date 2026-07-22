"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, User, Mail, Key, Tag, AlertCircle, Rocket, Store, CheckCircle2 } from "lucide-react";
import axios from "axios";
import { AUTH_API_URL_KEY, storeAdminSession } from "@/lib/auth/auth";
import LoadingSpinner from "@/components/LoadingSpinner";

// Standalone axios instance for onboarding — no interceptors, no auto-headers
const getOnboardingClient = () => {
  let baseURL = "http://127.0.0.1:8000/api/v1";
  if (typeof window !== "undefined") {
    const savedUrl = localStorage.getItem(AUTH_API_URL_KEY);
    if (savedUrl) baseURL = savedUrl;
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const pwdErr = validatePassword(password);
    if (pwdErr) {
      setError(pwdErr);
      setLoading(false);
      return;
    }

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
      className="min-h-screen flex flex-col justify-center items-center p-4 py-12"
      style={{ background: "linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)" }}
    >
      {/* Brand */}
      <div className="mb-8 text-center">
        <div className="inline-flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-indigo-600 shadow-lg shadow-indigo-600/40">
            <Store className="w-6 h-6 text-white" />
          </div>
          <span className="text-2xl font-black text-white tracking-tight">StoreReady</span>
        </div>
        <p className="text-indigo-300 text-sm mt-2 font-medium">Merchant Business Registration</p>
      </div>

      <div className="w-full max-w-lg bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-black text-white tracking-tight">Create Your Business</h1>
          <p className="text-indigo-200 text-sm font-medium">Launch your online store & merchant account in seconds</p>
        </div>

        {error && (
          <div className="p-4 rounded-2xl flex items-start gap-3 bg-rose-500/10 border border-rose-500/20" role="alert" aria-live="polite">
            <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0 text-rose-400" />
            <p className="text-xs font-semibold text-rose-200">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Business Name */}
          <div className="space-y-1.5">
            <label htmlFor="onboard-business-name" className="text-xs font-bold uppercase tracking-wider text-indigo-300">
              Business Name
            </label>
            <div className="relative">
              <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-400" />
              <input
                id="onboard-business-name"
                type="text"
                required
                placeholder="e.g. Apex Electronics & Apparel"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-medium text-white placeholder-white/30 bg-white/5 border-white/10 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 outline-none transition-all"
              />
            </div>
          </div>

          {/* Category */}
          <div className="space-y-1.5">
            <label htmlFor="onboard-category" className="text-xs font-bold uppercase tracking-wider text-indigo-300">
              Primary Business Category
            </label>
            <div className="relative">
              <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-400" />
              <select
                id="onboard-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-medium text-white bg-slate-900 border-white/10 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 outline-none transition-all cursor-pointer"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value} className="bg-slate-900 text-white">
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Owner Name */}
          <div className="space-y-1.5">
            <label htmlFor="onboard-owner-name" className="text-xs font-bold uppercase tracking-wider text-indigo-300">
              Owner Full Name
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-400" />
              <input
                id="onboard-owner-name"
                type="text"
                required
                autoComplete="name"
                placeholder="Jane Smith"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-medium text-white placeholder-white/30 bg-white/5 border-white/10 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 outline-none transition-all"
              />
            </div>
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <label htmlFor="onboard-email" className="text-xs font-bold uppercase tracking-wider text-indigo-300">
              Owner Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-400" />
              <input
                id="onboard-email"
                type="email"
                required
                autoComplete="email"
                placeholder="owner@mybusiness.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-medium text-white placeholder-white/30 bg-white/5 border-white/10 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 outline-none transition-all"
              />
            </div>
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <label htmlFor="onboard-password" className="text-xs font-bold uppercase tracking-wider text-indigo-300">
              Password
            </label>
            <div className="relative">
              <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-400" />
              <input
                id="onboard-password"
                type="password"
                required
                autoComplete="new-password"
                placeholder="Min 8 chars (1 uppercase, 1 lowercase, 1 number)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-medium text-white placeholder-white/30 bg-white/5 border-white/10 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 outline-none transition-all"
              />
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all duration-200 shadow-lg disabled:opacity-60 bg-indigo-600 hover:bg-indigo-500 active:scale-[0.98] text-white mt-2"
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
