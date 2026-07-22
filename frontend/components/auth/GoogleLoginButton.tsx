"use client";

import React, { useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { useAuth } from "@/lib/auth/auth-context";
import { AlertCircle } from "lucide-react";

export default function GoogleLoginButton() {
  const { loginWithGoogle } = useAuth();
  const [error, setError] = useState<string | null>(null);

  const handleSuccess = async (credentialResponse: any) => {
    if (!credentialResponse.credential) {
      setError("No credential returned from Google.");
      return;
    }
    setError(null);
    try {
      await loginWithGoogle(credentialResponse.credential);
    } catch (err: any) {
      const msg =
        err.response?.data?.detail ||
        err.message ||
        "Google login failed. Please verify your credentials.";
      setError(msg);
    }
  };

  const handleError = () => {
    setError("Google Sign-In was cancelled or failed to initialize.");
  };

  return (
    <div className="w-full flex flex-col items-center gap-3">
      {error && (
        <div className="w-full p-4 rounded-2xl flex items-start gap-3 bg-rose-500/10 border border-rose-500/20" role="alert">
          <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0 text-rose-400" />
          <p className="text-xs font-semibold text-rose-200">{error}</p>
        </div>
      )}
      <div className="w-full flex justify-center">
        <GoogleLogin
          onSuccess={handleSuccess}
          onError={handleError}
          useOneTap
          shape="rectangular"
          theme="outline"
          size="large"
          text="continue_with"
          width="100%"
        />
      </div>
    </div>
  );
}
