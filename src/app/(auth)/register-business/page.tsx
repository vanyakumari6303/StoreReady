"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, User, Mail, Key, Tag, AlertCircle, Rocket } from "lucide-react";
import axios from "axios";
import { AUTH_TOKEN_KEY, AUTH_TENANT_KEY } from "@/lib/auth/auth";
import LoadingSpinner from "@/components/LoadingSpinner";

// Standalone axios instance for onboarding — no interceptors, no auto-headers
const getOnboardingClient = () => {
  let baseURL = "http://localhost:8000/api/v1";
  if (typeof window !== "undefined") {
    const savedUrl = localStorage.getItem("storeready_api_url");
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
      // Use clean axios instance — NO X-Tenant-ID or Authorization headers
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

      // Store credentials in localStorage
      localStorage.setItem(AUTH_TOKEN_KEY, result.access_token);
      localStorage.setItem(AUTH_TENANT_KEY, result.tenant_id);
      localStorage.setItem("onboard_category", category);

      // Redirect to setup wizard — the AuthProvider will pick up the session
      window.location.href = "/setup-store";
    } catch (err) {
      console.error(err);
      const error = err as {
        response?: { data?: { message?: string; detail?: string } };
        message?: string;
      };
      setError(
        error.response?.data?.message ||
        error.response?.data?.detail ||
        error.message ||
        "Onboarding failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Reusable input field style
  const inputStyle = {
    backgroundColor: "var(--sr-background)",
    borderColor: "var(--sr-border)",
    color: "var(--sr-text-primary)",
    outline: "none",
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => {
    e.currentTarget.style.boxShadow = "0 0 0 2px var(--sr-primary)";
    e.currentTarget.style.borderColor = "var(--sr-primary)";
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => {
    e.currentTarget.style.boxShadow = "none";
    e.currentTarget.style.borderColor = "var(--sr-border)";
  };

  return (
    <div
      className="min-h-screen flex flex-col justify-center items-center p-4"
      style={{ backgroundColor: "var(--sr-background)" }}
    >
      <div
        className="w-full max-w-md rounded-3xl p-8 shadow-xl space-y-6 border"
        style={{
          backgroundColor: "var(--sr-surface)",
          borderColor: "var(--sr-border)",
        }}
      >
        {/* Branding */}
        <div className="flex flex-col items-center text-center space-y-2">
          <div
            className="p-3.5 rounded-2xl shadow-lg"
            style={{ backgroundColor: "var(--sr-primary)", color: "#2D3748" }}
          >
            <Building2 className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1
            className="text-2xl font-black tracking-tight"
            style={{ color: "var(--sr-text-primary)" }}
          >
            Create Your Business
          </h1>
          <p className="text-sm font-medium" style={{ color: "var(--sr-text-secondary)" }}>
            Set up a new business on StoreReady in seconds
          </p>
        </div>

        {error && (
          <div
            className="p-4 rounded-2xl flex items-start gap-3 border"
            style={{
              backgroundColor: "var(--sr-error-soft)",
              borderColor: "var(--sr-error)",
            }}
            role="alert"
            aria-live="polite"
          >
            <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" style={{ color: "var(--sr-error)" }} aria-hidden="true" />
            <p className="text-xs font-semibold leading-relaxed" style={{ color: "var(--sr-text-primary)" }}>
              {error}
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Business Name */}
          <div className="space-y-1.5">
            <label
              htmlFor="onboard-business-name"
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: "var(--sr-text-secondary)" }}
            >
              Business Name
            </label>
            <div className="relative">
              <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "var(--sr-text-muted)" }} aria-hidden="true" />
              <input
                id="onboard-business-name"
                type="text"
                required
                placeholder="My Awesome Store"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-medium"
                style={inputStyle}
                onFocus={handleFocus}
                onBlur={handleBlur}
              />
            </div>
          </div>

          {/* Category */}
          <div className="space-y-1.5">
            <label
              htmlFor="onboard-category"
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: "var(--sr-text-secondary)" }}
            >
              Business Category
            </label>
            <div className="relative">
              <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "var(--sr-text-muted)" }} aria-hidden="true" />
              <select
                id="onboard-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-medium appearance-none cursor-pointer"
                style={inputStyle}
                onFocus={handleFocus}
                onBlur={handleBlur}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Owner Name */}
          <div className="space-y-1.5">
            <label
              htmlFor="onboard-owner-name"
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: "var(--sr-text-secondary)" }}
            >
              Your Full Name
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "var(--sr-text-muted)" }} aria-hidden="true" />
              <input
                id="onboard-owner-name"
                type="text"
                required
                autoComplete="name"
                placeholder="Jane Smith"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-medium"
                style={inputStyle}
                onFocus={handleFocus}
                onBlur={handleBlur}
              />
            </div>
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <label
              htmlFor="onboard-email"
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: "var(--sr-text-secondary)" }}
            >
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "var(--sr-text-muted)" }} aria-hidden="true" />
              <input
                id="onboard-email"
                type="email"
                required
                autoComplete="email"
                placeholder="jane@mybusiness.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-medium"
                style={inputStyle}
                onFocus={handleFocus}
                onBlur={handleBlur}
              />
            </div>
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <label
              htmlFor="onboard-password"
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: "var(--sr-text-secondary)" }}
            >
              Password
            </label>
            <div className="relative">
              <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "var(--sr-text-muted)" }} aria-hidden="true" />
              <input
                id="onboard-password"
                type="password"
                required
                autoComplete="new-password"
                placeholder="Min. 8 chars, 1 uppercase, 1 lowercase, 1 digit"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-medium"
                style={inputStyle}
                onFocus={handleFocus}
                onBlur={handleBlur}
              />
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all duration-200 shadow-md disabled:opacity-60"
            style={{
              backgroundColor: "var(--sr-primary)",
              color: "#2D3748",
            }}
            onMouseEnter={(e) => {
              if (!loading) {
                (e.currentTarget as HTMLElement).style.opacity = "0.9";
                (e.currentTarget as HTMLElement).style.transform = "translateY(-1px)";
              }
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.opacity = loading ? "0.6" : "1";
              (e.currentTarget as HTMLElement).style.transform = "translateY(0)";
            }}
          >
            {loading ? (
              <LoadingSpinner size="sm" className="text-current" />
            ) : (
              <>
                <Rocket className="w-4 h-4" />
                Launch My Business
              </>
            )}
          </button>
        </form>

        {/* Footer */}
        <div className="text-center pt-2 space-y-1">
          <p className="text-xs font-medium" style={{ color: "var(--sr-text-muted)" }}>
            Already have a business?{" "}
            <button
              onClick={() => router.push("/login")}
              className="font-bold hover:underline transition-colors"
              style={{ color: "var(--sr-primary)" }}
            >
              Sign In
            </button>
          </p>
          <p className="text-xs font-medium" style={{ color: "var(--sr-text-muted)" }}>
            Need to join an existing tenant?{" "}
            <button
              onClick={() => router.push("/register")}
              className="font-bold hover:underline transition-colors"
              style={{ color: "var(--sr-primary)" }}
            >
              Register as Staff
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
