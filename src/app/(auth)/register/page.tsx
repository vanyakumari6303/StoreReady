"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Store, User, Mail, Database, Key, AlertCircle } from "lucide-react";
import { useAuth } from "@/lib/auth/auth-context";
import LoadingSpinner from "@/components/LoadingSpinner";

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [tenantId, setTenantId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setTenantId(localStorage.getItem("storeready_tenant_id") || "");
    }
  }, []);

  const validatePassword = (pwd: string): string | null => {
    if (pwd.length < 8) {
      return "Password must be at least 8 characters long.";
    }
    if (!/[A-Z]/.test(pwd)) {
      return "Password must contain at least one uppercase letter.";
    }
    if (!/[a-z]/.test(pwd)) {
      return "Password must contain at least one lowercase letter.";
    }
    if (!/\d/.test(pwd)) {
      return "Password must contain at least one digit.";
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Validate tenant ID
    if (!tenantId.trim()) {
      setError("Tenant ID is required.");
      setLoading(false);
      return;
    }

    // Validate password complexity
    const pwdErr = validatePassword(password);
    if (pwdErr) {
      setError(pwdErr);
      setLoading(false);
      return;
    }

    try {
      await register(fullName, email, password, tenantId.trim());
      // Successful registration auto-logins and redirects via AuthProvider
      router.refresh();
    } catch (err) {
      console.error(err);
      const e = err as { response?: { data?: { detail?: string } }; message?: string };
      setError(
        e.response?.data?.detail ||
        e.message ||
        "Registration failed. Please make sure the Tenant ID exists and email is not registered."
      );
    } finally {
      setLoading(false);
    }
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
            <Store className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1
            className="text-2xl font-black tracking-tight"
            style={{ color: "var(--sr-text-primary)" }}
          >
            Register SaaS Owner
          </h1>
          <p className="text-sm font-medium" style={{ color: "var(--sr-text-secondary)" }}>
            Create an owner user under an existing tenant context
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
          {/* Helper to render each field */}
          {([
            { id: "reg-fullname", label: "Full Name",       type: "text",     placeholder: "Vanya Kumari",                                 value: fullName, setter: setFullName, auto: "name",             Icon: User },
            { id: "reg-tenant",  label: "Tenant ID (UUID)", type: "text",     placeholder: "00000000-0000-0000-0000-000000000000",          value: tenantId, setter: setTenantId, auto: "off",              Icon: Database },
            { id: "reg-email",   label: "Email Address",    type: "email",    placeholder: "name@organization.com",                         value: email,    setter: setEmail,    auto: "email",            Icon: Mail },
            { id: "reg-pass",    label: "Password",         type: "password", placeholder: "Min. 8 chars, 1 uppercase, 1 lowercase, 1 digit", value: password, setter: setPassword, auto: "new-password",  Icon: Key },
          ] as const).map(({ id, label, type, placeholder, value, setter, auto, Icon: FieldIcon }) => (
            <div key={id} className="space-y-1.5">
              <label
                htmlFor={id}
                className="text-xs font-bold uppercase tracking-wider"
                style={{ color: "var(--sr-text-secondary)" }}
              >
                {label}
              </label>
              <div className="relative">
                <FieldIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "var(--sr-text-muted)" }} aria-hidden="true" />
                <input
                  id={id}
                  type={type}
                  required
                  autoComplete={auto}
                  placeholder={placeholder}
                  value={value}
                  onChange={(e) => setter(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-medium"
                  style={{
                    backgroundColor: "var(--sr-background)",
                    borderColor: "var(--sr-border)",
                    color: "var(--sr-text-primary)",
                    outline: "none",
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.boxShadow = "0 0 0 2px var(--sr-primary)";
                    e.currentTarget.style.borderColor = "var(--sr-primary)";
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.boxShadow = "none";
                    e.currentTarget.style.borderColor = "var(--sr-border)";
                  }}
                />
              </div>
            </div>
          ))}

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
              "Create Account"
            )}
          </button>
        </form>

        <div className="text-center pt-2">
          <p className="text-xs font-medium" style={{ color: "var(--sr-text-muted)" }}>
            Already have an account?{" "}
            <button
              onClick={() => router.push("/login")}
              className="font-bold hover:underline transition-colors"
              style={{ color: "var(--sr-primary)" }}
            >
              Sign In
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
