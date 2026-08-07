"use client";

import React, { useState } from "react";
import { useGoogleLogin } from "@react-oauth/google";
import { AlertCircle } from "lucide-react";
import { storefrontApi } from "@/lib/api/client";
import { storeCustomerSession } from "@/lib/auth/auth";
import { StorefrontToken } from "@/types/api";

interface StorefrontGoogleLoginButtonProps {
  onSuccess?: () => void;
}

function GoogleCustomButton({ onCredential }: { onCredential: (credential: string) => void }) {
  const login = useGoogleLogin({
    onSuccess: (tokenResponse) => {
      if (tokenResponse.access_token) {
        onCredential(tokenResponse.access_token);
      }
    },
    onError: () => {
      console.warn("Google OAuth popup failed");
    },
  });

  return (
    <button
      type="button"
      onClick={() => login()}
      className="w-full flex items-center justify-center gap-3 py-3 px-4 bg-white hover:bg-slate-50 active:scale-[0.99] text-slate-700 font-bold text-sm rounded-xl border border-slate-200 shadow-md transition-all duration-200"
    >
      <svg className="w-5 h-5 flex-shrink-0" viewBox="0 0 24 24">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
      </svg>
      <span>Sign in with Google</span>
    </button>
  );
}

export default function StorefrontGoogleLoginButton({ onSuccess }: StorefrontGoogleLoginButtonProps) {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleCredential = async (credential: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await storefrontApi.post<StorefrontToken>("/storefront/auth/google-login", { credential });
      const data = res.data;
      // Store customer session (not admin session)
      storeCustomerSession(
        data.access_token,
        data.refresh_token || "",
        data.tenant_id.toString(),
        data.customer_id?.toString()
      );
      if (onSuccess) onSuccess();
    } catch (err: any) {
      const msg =
        err.response?.data?.detail ||
        err.message ||
        "Google sign-in failed. Please try again.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full flex flex-col items-center gap-3">
      {error && (
        <div className="w-full p-4 rounded-2xl flex items-start gap-3 bg-rose-50 border border-rose-200" role="alert">
          <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0 text-rose-500" />
          <p className="text-xs font-semibold text-rose-600">{error}</p>
        </div>
      )}
      <div className="w-full">
        {loading ? (
          <div className="w-full flex items-center justify-center gap-3 py-3 px-4 bg-slate-100 text-slate-400 font-bold text-sm rounded-xl border border-slate-200">
            Signing in...
          </div>
        ) : (
          <GoogleCustomButton onCredential={handleCredential} />
        )}
      </div>
    </div>
  );
}
