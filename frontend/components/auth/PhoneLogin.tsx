"use client";

import React, { useState, useEffect, useRef } from "react";
import { Phone, ArrowRight, CheckCircle2, AlertCircle, Loader2, Sparkles, KeyRound } from "lucide-react";
import { sendPhoneOtp, verifyPhoneOtp } from "@/lib/auth/sms-auth-service";
import { storeAdminSession, storeCustomerSession, getStoredAdminTenantId } from "@/lib/auth/auth";
import { useRouter, usePathname } from "next/navigation";

interface PhoneLoginProps {
  onSuccess?: () => void;
}

export default function PhoneLogin({ onSuccess }: PhoneLoginProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [otpArray, setOtpArray] = useState<string[]>(Array(6).fill(""));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(60);

  // References for the 6 OTP input boxes
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Auto-resolve tenant ID from path or config
  const getActiveTenantId = (): string | undefined => {
    if (typeof window !== "undefined") {
      // For customer portal, the tenant might be stored under customer keys
      const stored = localStorage.getItem("STOREREADY_ADMIN_TENANT_ID") || getStoredAdminTenantId();
      return stored || undefined;
    }
    return undefined;
  };

  // Countdown timer effect
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (step === "otp" && countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [step, countdown]);

  // Autofocus the first OTP box when transitioning to OTP step
  useEffect(() => {
    if (step === "otp") {
      setTimeout(() => {
        inputRefs.current[0]?.focus();
      }, 100);
    }
  }, [step]);

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      const activeTenant = getActiveTenantId();
      const res = await sendPhoneOtp(phone, activeTenant);
      setMessage(res.message || "OTP code sent via SMS!");
      setStep("otp");
      setCountdown(60);
      setOtpArray(Array(6).fill(""));
    } catch (err: any) {
      setError(err.message || "Failed to send OTP code.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const otpCode = otpArray.join("");
    if (otpCode.length !== 6) {
      setError("Please enter the complete 6-digit verification code.");
      setLoading(false);
      return;
    }

    try {
      const activeTenant = getActiveTenantId();
      const res = await verifyPhoneOtp(phone, otpCode, activeTenant);

      // Save credentials. If scope is customer, store customer session; else admin session
      const isCustomerScope = pathname.includes("/store");
      if (isCustomerScope) {
        storeCustomerSession(
          res.access_token,
          res.refresh_token || "",
          res.user.tenant_id,
          res.user.id
        );
      } else {
        storeAdminSession(res.access_token, res.refresh_token, res.user.tenant_id);
      }

      if (onSuccess) {
        onSuccess();
      } else {
        router.push(isCustomerScope ? "/store" : "/dashboard");
      }
    } catch (err: any) {
      setError(err.message || "Verification failed.");
    } finally {
      setLoading(false);
    }
  };

  // Handler for OTP character change
  const handleOtpChange = (index: number, value: string) => {
    const cleanValue = value.replace(/[^0-9]/g, ""); // numbers only
    if (!cleanValue) {
      const newOtp = [...otpArray];
      newOtp[index] = "";
      setOtpArray(newOtp);
      return;
    }

    // Set value of this index to the last digit typed
    const digit = cleanValue[cleanValue.length - 1];
    const newOtp = [...otpArray];
    newOtp[index] = digit;
    setOtpArray(newOtp);

    // Auto-advance to next input field
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  // Handler for Backspace and back-tracking
  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (!otpArray[index] && index > 0) {
        // Input is empty, go backward and clear previous box
        const newOtp = [...otpArray];
        newOtp[index - 1] = "";
        setOtpArray(newOtp);
        inputRefs.current[index - 1]?.focus();
      } else {
        // Clear current index
        const newOtp = [...otpArray];
        newOtp[index] = "";
        setOtpArray(newOtp);
      }
    }
  };

  // Paste support: paste e.g. "123456" to auto-fill all boxes
  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").trim().replace(/[^0-9]/g, "");
    if (pastedData.length === 6) {
      const chars = pastedData.split("");
      setOtpArray(chars);
      inputRefs.current[5]?.focus();
    }
  };

  return (
    <div className="space-y-4 text-[#1E1E1E]">
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2 animate-pulse">
          <AlertCircle className="w-4.5 h-4.5 flex-shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {message && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-[#345C32] text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4.5 h-4.5 flex-shrink-0 text-[#345C32]" />
          <span>{message}</span>
        </div>
      )}

      {step === "phone" ? (
        <form onSubmit={handleSendOtp} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-[#5F6368] block">
              Phone Number (E.164 format)
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9AA0A6]" />
              <input
                type="tel"
                required
                placeholder="+919876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-zinc-200 bg-zinc-50/50 text-sm text-[#1E1E1E] focus:outline-none focus:border-[#345C32] focus:ring-2 focus:ring-[#A7F0DD]/40 transition-all font-medium"
              />
            </div>
            <p className="text-[11px] text-[#5F6368] leading-tight">
              Must include country code (e.g. +91 for India, +1 for US, +44 for UK).
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#345C32] hover:bg-[#284926] active:scale-[0.99] text-white font-bold text-sm shadow-md transition-all disabled:opacity-50 disabled:scale-100"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                Send OTP Code <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp} className="space-y-5">
          <div className="space-y-2.5 text-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-[#345C32] uppercase tracking-wider">
              <Sparkles className="w-3 h-3 text-[#345C32]" /> Confirm Identity
            </div>
            <p className="text-xs text-[#5F6368] font-semibold">
              We sent a 6-digit verification code to <span className="font-mono text-zinc-800">{phone}</span>
            </p>

            {/* Premium 6 OTP Input Boxes */}
            <div className="flex justify-between items-center gap-2 pt-2 px-1">
              {Array(6)
                .fill(0)
                .map((_, i) => (
                  <input
                    key={i}
                    ref={(el) => {
                      inputRefs.current[i] = el;
                    }}
                    type="text"
                    pattern="[0-9]*"
                    inputMode="numeric"
                    maxLength={1}
                    value={otpArray[i]}
                    onChange={(e) => handleOtpChange(i, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(i, e)}
                    onPaste={handleOtpPaste}
                    className="w-12 h-13 text-center text-xl font-bold bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:border-[#345C32] focus:ring-2 focus:ring-[#A7F0DD]/40 outline-none transition-all shadow-inner font-mono text-[#1E1E1E]"
                  />
                ))}
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setStep("phone")}
                className="w-1/3 py-2.5 rounded-xl border border-zinc-200 bg-white text-[#5F6368] font-bold text-xs hover:bg-zinc-50 transition-all active:scale-[0.98]"
              >
                Change Phone
              </button>
              <button
                type="submit"
                disabled={loading}
                className="w-2/3 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#345C32] hover:bg-[#284926] active:scale-[0.98] text-white font-bold text-sm shadow-md transition-all disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Verify & Sign In"}
              </button>
            </div>

            {/* Resend & Countdown state */}
            <div className="text-center text-xs font-semibold text-[#5F6368] pt-1">
              {countdown > 0 ? (
                <span>Resend code in <span className="font-mono text-zinc-800">{countdown}s</span></span>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSendOtp()}
                  className="text-[#345C32] font-bold hover:underline"
                >
                  Resend Verification Code
                </button>
              )}
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
