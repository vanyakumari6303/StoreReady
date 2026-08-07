"use client";

import React, { useState, useEffect } from "react";
import { 
  Building, Shield, Bell, Key, Save, Phone, CheckCircle2, 
  AlertCircle, CreditCard, Truck, MessageSquare, Mail, Globe, RefreshCw 
} from "lucide-react";
import { getStoredTenantId, AUTH_CURRENCY_KEY } from "@/lib/auth/auth";
import { defaultStorageProvider } from "@/lib/core/storage/storage-provider";
import { useAuth } from "@/lib/auth/auth-context";
import { api } from "@/lib/api/client";

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState("tenant");
  const [currency, setCurrency] = useState("INR");
  const [tenantId, setTenantId] = useState("");
  const [copied, setCopied] = useState(false);

  const { user, refresh } = useAuth();
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [phoneSuccess, setPhoneSuccess] = useState<string | null>(null);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);

  // Profile edit states
  const [isEditingAccount, setIsEditingAccount] = useState(false);
  const [editFullName, setEditFullName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [accountError, setAccountError] = useState<string | null>(null);
  const [accountSuccess, setAccountSuccess] = useState<string | null>(null);
  const [updatingAccount, setUpdatingAccount] = useState(false);

  // Integrations states
  const [integrations, setIntegrations] = useState<any[]>([]);
  const [loadingIntegrations, setLoadingIntegrations] = useState(true);
  const [testingProvider, setTestingProvider] = useState<string | null>(null);
  const [savingProvider, setSavingProvider] = useState<string | null>(null);

  // Razorpay
  const [razorpayKeyId, setRazorpayKeyId] = useState("");
  const [razorpayKeySecret, setRazorpayKeySecret] = useState("");
  const [razorpayWebhookSecret, setRazorpayWebhookSecret] = useState("");
  const [razorpayActive, setRazorpayActive] = useState(false);

  // Twilio
  const [twilioSid, setTwilioSid] = useState("");
  const [twilioToken, setTwilioToken] = useState("");
  const [twilioFrom, setTwilioFrom] = useState("");
  const [twilioActive, setTwilioActive] = useState(false);

  // Email (SendGrid / SMTP)
  const [emailType, setEmailType] = useState("smtp");
  const [emailSender, setEmailSender] = useState("");
  const [smtpHost, setSmtpHost] = useState("");
  const [smtpPort, setSmtpPort] = useState("587");
  const [smtpUsername, setSmtpUsername] = useState("");
  const [smtpPassword, setSmtpPassword] = useState("");
  const [smtpUseTls, setSmtpUseTls] = useState(true);
  const [sendgridApiKey, setSendgridApiKey] = useState("");
  const [emailActive, setEmailActive] = useState(false);

  // Shiprocket
  const [shiprocketEmail, setShiprocketEmail] = useState("");
  const [shiprocketPassword, setShiprocketPassword] = useState("");
  const [shiprocketActive, setShiprocketActive] = useState(false);

  // Delhivery
  const [delhiveryToken, setDelhiveryToken] = useState("");
  const [delhiveryActive, setDelhiveryActive] = useState(false);

  // Google
  const [googleClientId, setGoogleClientId] = useState("");
  const [googleClientSecret, setGoogleClientSecret] = useState("");
  const [googleActive, setGoogleActive] = useState(false);

  useEffect(() => {
    if (user) {
      setPhone(user.phone || "");
      setEditFullName(user.full_name || "");
      setEditEmail(user.email || "");
    }
  }, [user]);

  const handleSendOtp = async () => {
    setPhoneError(null);
    setPhoneSuccess(null);
    if (!phone.trim().startsWith("+") || isNaN(Number(phone.trim().slice(1)))) {
      setPhoneError("Phone number must start with '+' followed by country code and digits (e.g., +919876543210).");
      return;
    }
    setSendingOtp(true);
    try {
      await api.post("/auth/phone/send-otp", { phone: phone.trim() }, {
        headers: {
          "X-Tenant-ID": getStoredTenantId() || "default"
        }
      });
      setOtpSent(true);
      setPhoneSuccess("Verification code sent to your phone!");
    } catch (err) {
      console.error(err);
      const e = err as { response?: { data?: { detail?: string } } };
      setPhoneError(e.response?.data?.detail || "Failed to send verification SMS. Please check format.");
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    setPhoneError(null);
    setPhoneSuccess(null);
    if (otp.trim().length !== 6) {
      setPhoneError("Verification code must be exactly 6 digits.");
      return;
    }
    setVerifyingOtp(true);
    try {
      await api.post("/auth/phone/verify-otp", { phone: phone.trim(), otp: otp.trim() }, {
        headers: {
          "X-Tenant-ID": getStoredTenantId() || "default"
        }
      });
      setPhoneSuccess("Mobile number verified successfully!");
      setOtpSent(false);
      setOtp("");
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (err) {
      console.error(err);
      const e = err as { response?: { data?: { detail?: string } } };
      setPhoneError(e.response?.data?.detail || "Invalid or expired OTP code.");
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleSaveAccountDetails = async () => {
    setAccountError(null);
    setAccountSuccess(null);
    if (!editFullName.trim()) {
      setAccountError("Full Name cannot be empty.");
      return;
    }
    if (!editEmail.trim()) {
      setAccountError("Email Address cannot be empty.");
      return;
    }
    setUpdatingAccount(true);
    try {
      await api.put("/auth/me", {
        full_name: editFullName.trim(),
        email: editEmail.trim(),
      }, {
        headers: {
          "X-Tenant-ID": getStoredTenantId() || "default"
        }
      });
      await refresh();
      setAccountSuccess("Account details updated successfully!");
      setIsEditingAccount(false);
    } catch (err) {
      console.error(err);
      const e = err as { response?: { data?: { detail?: string } } };
      setAccountError(e.response?.data?.detail || "Failed to update account details.");
    } finally {
      setUpdatingAccount(false);
    }
  };

  const fetchIntegrations = async () => {
    try {
      const response = await api.get("/integrations", {
        headers: { "X-Tenant-ID": getStoredTenantId() || "default" }
      }).catch(() => ({ data: [] }));
      
      const data = Array.isArray(response?.data) ? response.data : [];
      setIntegrations(data);
      
      const rp = data.find((i: any) => i.provider === "razorpay");
      if (rp && rp.masked_credentials) {
        setRazorpayKeyId(rp.masked_credentials.key_id || "");
        setRazorpayKeySecret(rp.masked_credentials.key_secret || "");
        setRazorpayWebhookSecret(rp.webhook_configured ? "••••••••" : "");
        setRazorpayActive(rp.is_active || false);
      }
      const tw = data.find((i: any) => i.provider === "twilio");
      if (tw && tw.masked_credentials) {
        setTwilioSid(tw.masked_credentials.account_sid || "");
        setTwilioToken(tw.masked_credentials.auth_token || "");
        setTwilioFrom(tw.masked_credentials.from_number || "");
        setTwilioActive(tw.is_active || false);
      }
      const em = data.find((i: any) => i.provider === "email");
      if (em && em.masked_credentials) {
        setEmailType(em.masked_credentials.type || "smtp");
        setEmailSender(em.masked_credentials.sender || "");
        setSmtpHost(em.masked_credentials.host || "");
        setSmtpPort(em.masked_credentials.port || "587");
        setSmtpUsername(em.masked_credentials.username || "");
        setSmtpPassword(em.masked_credentials.password || "");
        setSmtpUseTls(em.masked_credentials.use_tls !== "False");
        setSendgridApiKey(em.masked_credentials.api_key || "");
        setEmailActive(em.is_active || false);
      }
      const sr = data.find((i: any) => i.provider === "shiprocket");
      if (sr && sr.masked_credentials) {
        setShiprocketEmail(sr.masked_credentials.email || "");
        setShiprocketPassword(sr.masked_credentials.password || "");
        setShiprocketActive(sr.is_active || false);
      }
      const dv = data.find((i: any) => i.provider === "delhivery");
      if (dv && dv.masked_credentials) {
        setDelhiveryToken(dv.masked_credentials.token || "");
        setDelhiveryActive(dv.is_active || false);
      }
      const gg = data.find((i: any) => i.provider === "google");
      if (gg && gg.masked_credentials) {
        setGoogleClientId(gg.masked_credentials.client_id || "");
        setGoogleClientSecret(gg.masked_credentials.client_secret || "");
        setGoogleActive(gg.is_active || false);
      }
    } catch (err) {
      console.warn("Integrations load handled gracefully:", err);
    } finally {
      setLoadingIntegrations(false);
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      setCurrency(defaultStorageProvider.get<string>(AUTH_CURRENCY_KEY) || "INR");
      setTenantId(getStoredTenantId() || "N/A");
    }
    fetchIntegrations();
  }, []);

  const handleSaveTenantSettings = () => {
    if (typeof window !== "undefined") {
      defaultStorageProvider.set(AUTH_CURRENCY_KEY, currency);
      alert("Tenant global settings updated!");
      window.location.reload();
    }
  };

  const handleUpdateIntegration = async (provider: string, credentials: any, webhookSecret?: string, isActive: boolean = true) => {
    setSavingProvider(provider);
    try {
      await api.put(`/integrations/${provider}`, {
        credentials,
        webhook_secret: webhookSecret,
        is_active: isActive
      }, {
        headers: { "X-Tenant-ID": getStoredTenantId() || "default" }
      });
      alert(`${provider.toUpperCase()} settings saved successfully.`);
      fetchIntegrations();
    } catch (err) {
      console.error(err);
      alert(`Failed to save ${provider} integration settings.`);
    } finally {
      setSavingProvider(null);
    }
  };

  const handleTestConnection = async (provider: string, credentials: any) => {
    setTestingProvider(provider);
    try {
      const { data } = await api.post(`/integrations/${provider}/test-connection`, {
        credentials
      }, {
        headers: { "X-Tenant-ID": getStoredTenantId() || "default" }
      });
      alert(`Connection Check: ${data.message}`);
    } catch (err: any) {
      console.error(err);
      const detail = err.response?.data?.detail || "Connection check failed.";
      alert(`Connection Check Failed: ${detail}`);
    } finally {
      setTestingProvider(null);
    }
  };

  const tabs = [
    { id: "tenant", name: "Tenant Settings", icon: Building },
    { id: "account", name: "Account Details", icon: Shield },
    { id: "notifications", name: "Notifications", icon: Bell },
    { id: "keys", name: "API & Webhook Keys", icon: Key },
  ];

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="border-b border-[#E4E8E3] pb-5">
        <h2 className="text-2xl md:text-3xl font-black tracking-tight text-[#1E1E1E]">
          System Settings
        </h2>
        <p className="text-[#5F6368] font-semibold text-xs mt-1">
          Customize tenant properties, credentials, outbound webhooks, and communication routes.
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Navigation Tabs */}
        <div className="w-full lg:w-64 flex flex-row lg:flex-col gap-1.5 p-1.5 bg-white border border-[#E4E8E3] rounded-2xl overflow-x-auto shadow-sm">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold tracking-wide transition-all whitespace-nowrap lg:w-full cursor-pointer ${
                  isActive
                    ? "bg-[#345C32] text-white shadow-sm"
                    : "text-[#5F6368] hover:text-[#1E1E1E] hover:bg-[#F7F9F7]"
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.name}
              </button>
            );
          })}
        </div>

        {/* Settings Panel Content */}
        <div className="flex-1 w-full p-6 md:p-8 bg-white border border-[#E4E8E3] rounded-2xl shadow-sm space-y-6">
          {activeTab === "tenant" && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-black text-[#1E1E1E]">Tenant Organization</h3>
                <p className="text-xs text-[#5F6368] font-semibold mt-0.5">Configure global parameters for your organization tenant</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-[#1E1E1E]">Organization Name</label>
                  <input
                    type="text"
                    defaultValue="StoreReady Inc."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4E8E3] bg-[#F7F9F7] text-xs font-semibold text-[#1E1E1E] focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32]"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-[#1E1E1E]">Tenant Slug</label>
                  <input
                    type="text"
                    defaultValue="storeready-inc"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4E8E3] bg-[#F7F9F7] text-xs font-semibold text-[#1E1E1E] focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32]"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-[#1E1E1E]">Billing Currency</label>
                  <select 
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4E8E3] bg-[#F7F9F7] text-xs font-semibold text-[#1E1E1E] focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32]"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="INR">INR (₹)</option>
                    <option value="EUR">EUR (€)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end pt-6 border-t border-[#E4E8E3]">
                <button
                  type="button"
                  onClick={handleSaveTenantSettings}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#345C32] hover:bg-[#284926] text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
                >
                  <Save className="w-4 h-4" /> Save Tenant Settings
                </button>
              </div>
            </div>
          )}

          {activeTab === "account" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-black text-[#1E1E1E]">Account Details</h3>
                  <p className="text-xs text-[#5F6368] font-semibold mt-0.5">Manage your profile credentials and password</p>
                </div>
                {!isEditingAccount ? (
                  <button
                    type="button"
                    onClick={() => {
                      setEditFullName(user?.full_name || "");
                      setEditEmail(user?.email || "");
                      setIsEditingAccount(true);
                      setAccountError(null);
                      setAccountSuccess(null);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#345C32] hover:bg-[#345C32]/5 text-[#345C32] text-xs font-bold transition-all cursor-pointer bg-transparent"
                  >
                    Edit Profile
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={updatingAccount}
                      onClick={() => setIsEditingAccount(false)}
                      className="px-4 py-2 rounded-xl border border-[#E4E8E3] hover:bg-[#F7F9F7] text-[#1E1E1E] text-xs font-bold transition-all cursor-pointer bg-transparent"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={updatingAccount}
                      onClick={handleSaveAccountDetails}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#345C32] hover:bg-[#284926] text-white text-xs font-bold transition-all cursor-pointer"
                    >
                      {updatingAccount ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Saving...
                        </>
                      ) : (
                        "Save Changes"
                      )}
                    </button>
                  </div>
                )}
              </div>

              {accountError && (
                <div className="p-3.5 rounded-xl border border-red-200 bg-red-50 text-xs font-semibold text-red-600 flex items-start gap-2 animate-fade-in">
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <span>{accountError}</span>
                </div>
              )}

              {accountSuccess && (
                <div className="p-3.5 rounded-xl border border-[#A7F0DD] bg-[#EBFBF6] text-xs font-bold text-[#345C32] flex items-start gap-2 animate-fade-in">
                  <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <span>{accountSuccess}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-[#1E1E1E]">Full Name</label>
                  <input
                    type="text"
                    value={isEditingAccount ? editFullName : (user?.full_name || "")}
                    onChange={(e) => setEditFullName(e.target.value)}
                    readOnly={!isEditingAccount}
                    className={`w-full px-3.5 py-2.5 rounded-xl border transition-all text-xs font-extrabold text-[#1E1E1E] focus:outline-none ${
                      isEditingAccount 
                        ? "border-[#345C32] bg-white focus:ring-2 focus:ring-[#A7F0DD]/30" 
                        : "border-[#E4E8E3] bg-[#F7F9F7]"
                    }`}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-[#1E1E1E]">Email Address</label>
                  <input
                    type="email"
                    value={isEditingAccount ? editEmail : (user?.email || "")}
                    onChange={(e) => setEditEmail(e.target.value)}
                    readOnly={!isEditingAccount}
                    className={`w-full px-3.5 py-2.5 rounded-xl border transition-all text-xs font-extrabold text-[#1E1E1E] focus:outline-none ${
                      isEditingAccount 
                        ? "border-[#345C32] bg-white focus:ring-2 focus:ring-[#A7F0DD]/30" 
                        : "border-[#E4E8E3] bg-[#F7F9F7]"
                    }`}
                  />
                </div>
                
                <div className="space-y-2 md:col-span-2">
                  <label className="text-xs font-bold text-[#1E1E1E]">Tenant ID</label>
                  <div className="relative flex items-center max-w-md">
                    <input
                      type="text"
                      value={tenantId}
                      readOnly
                      className="w-full pl-3.5 pr-20 py-2.5 rounded-xl border border-[#E4E8E3] bg-[#F7F9F7] text-xs font-mono font-bold text-[#1E1E1E] focus:outline-none select-all"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(tenantId);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      }}
                      className="absolute right-2 px-3 py-1.5 rounded-lg bg-[#E4E8E3] hover:bg-zinc-300 text-xs font-bold text-[#1E1E1E] transition-colors cursor-pointer"
                    >
                      {copied ? "Copied!" : "Copy"}
                    </button>
                  </div>
                </div>

                <div className="space-y-4 md:col-span-2 p-5 rounded-2xl border border-[#E4E8E3] bg-[#F7F9F7]">
                  <div className="flex items-center gap-2.5">
                    <Phone className="w-5 h-5 text-[#345C32]" />
                    <div>
                      <h4 className="text-sm font-extrabold text-[#1E1E1E]">Mobile Number Verification</h4>
                      <p className="text-xs text-[#5F6368] font-semibold mt-0.5">Secure your StoreReady account with phone SMS verification</p>
                    </div>
                  </div>

                  {phoneError && (
                    <div className="p-3.5 rounded-xl border border-red-200 bg-red-50 text-xs font-semibold text-red-600 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                      <span>{phoneError}</span>
                    </div>
                  )}

                  {phoneSuccess && (
                    <div className="p-3.5 rounded-xl border border-[#A7F0DD] bg-[#EBFBF6] text-xs font-bold text-[#345C32] flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" />
                      <span>{phoneSuccess}</span>
                    </div>
                  )}

                  {user?.phone ? (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-[#A7F0DD] bg-[#EBFBF6]">
                      <div className="space-y-1">
                        <span className="text-[10px] uppercase font-black text-[#345C32] tracking-wider">Verified Mobile Number</span>
                        <p className="text-sm font-mono text-[#1E1E1E] font-bold">{user.phone}</p>
                      </div>
                      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#345C32] text-white text-xs font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-[#1E1E1E] uppercase tracking-wider">Phone Number (E.164 Format)</label>
                          <input
                            type="text"
                            placeholder="+919876543210"
                            disabled={otpSent || sendingOtp || verifyingOtp}
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4E8E3] bg-white text-xs font-bold text-[#1E1E1E] placeholder:text-[#9AA0A6] focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32]"
                          />
                        </div>

                        {otpSent && (
                          <div className="space-y-1.5 animate-fade-in">
                            <label className="text-xs font-bold text-[#1E1E1E] uppercase tracking-wider">6-Digit OTP Code</label>
                            <input
                              type="text"
                              maxLength={6}
                              placeholder="123456"
                              disabled={verifyingOtp}
                              value={otp}
                              onChange={(e) => setOtp(e.target.value)}
                              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4E8E3] bg-white text-xs font-bold text-[#1E1E1E] placeholder:text-[#9AA0A6] focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32] tracking-widest text-center"
                            />
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-3 pt-2">
                        {!otpSent ? (
                          <button
                            type="button"
                            onClick={handleSendOtp}
                            disabled={sendingOtp || !phone.trim()}
                            className="px-4 py-2.5 rounded-xl bg-[#345C32] hover:bg-[#284926] text-white text-xs font-bold shadow-sm transition-all disabled:opacity-60 cursor-pointer"
                          >
                            {sendingOtp ? "Sending SMS..." : "Send Verification SMS"}
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={handleVerifyOtp}
                              disabled={verifyingOtp || otp.length !== 6}
                              className="px-4 py-2.5 rounded-xl bg-[#345C32] hover:bg-[#284926] text-white text-xs font-bold shadow-sm transition-all disabled:opacity-60 cursor-pointer"
                            >
                              {verifyingOtp ? "Verifying..." : "Verify Code"}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOtpSent(false);
                                setOtp("");
                                setPhoneError(null);
                                setPhoneSuccess(null);
                              }}
                              className="px-4 py-2.5 rounded-xl border border-[#E4E8E3] bg-white hover:bg-[#F7F9F7] text-[#5F6368] text-xs font-bold transition-all cursor-pointer"
                            >
                              Cancel
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === "notifications" && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-black text-[#1E1E1E]">Notification Preferences</h3>
                <p className="text-xs text-[#5F6368] font-semibold mt-0.5">Configure outbound alerting options for staff and customers</p>
              </div>

              <div className="space-y-3">
                {[
                  { name: "Email Alerts", desc: "Send summary emails on low stock alerts and orders.", defaultChecked: true },
                  { name: "SMS Delivery Updates", desc: "Notify customers via SMS on label creation.", defaultChecked: false },
                  { name: "Slack Real-time Webhooks", desc: "Post logs to your slack workspace directly.", defaultChecked: true },
                ].map((item, idx) => (
                  <label key={idx} className="flex items-start gap-3.5 p-4 rounded-2xl border border-[#E4E8E3] bg-[#F7F9F7] hover:border-[#345C32] transition-all cursor-pointer">
                    <input type="checkbox" defaultChecked={item.defaultChecked} className="mt-0.5 accent-[#345C32] h-4.5 w-4.5 rounded cursor-pointer" />
                    <div>
                      <p className="text-sm font-extrabold text-[#1E1E1E]">{item.name}</p>
                      <p className="text-xs text-[#5F6368] font-semibold mt-0.5">{item.desc}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}

          {activeTab === "keys" && (
            <div className="space-y-8">
              <div>
                <h3 className="text-lg font-black text-[#1E1E1E]">API Credentials & Keys</h3>
                <p className="text-xs text-[#5F6368] font-semibold mt-0.5">Integrate credentials for secure external checkout providers and integrations.</p>
              </div>

              {loadingIntegrations ? (
                <div className="flex items-center justify-center py-10 gap-2 text-sm text-[#5F6368] font-bold">
                  <RefreshCw className="w-5 h-5 animate-spin text-[#345C32]" /> Loading configurations...
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Razorpay Integration */}
                  <div className="p-6 rounded-2xl border border-[#E4E8E3] bg-[#F7F9F7] space-y-4 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <CreditCard className="w-5 h-5 text-[#345C32]" />
                        <div>
                          <h4 className="text-sm font-extrabold text-[#1E1E1E]">Razorpay Payments</h4>
                          <p className="text-xs text-[#5F6368] font-semibold">Process secure credit cards and UPI checkouts</p>
                        </div>
                      </div>
                      <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border ${
                        razorpayActive ? "bg-[#EBFBF6] text-[#345C32] border-[#A7F0DD]" : "bg-zinc-100 text-[#5F6368] border-[#E4E8E3]"
                      }`}>
                        <span className={`w-2 h-2 rounded-full ${razorpayActive ? "bg-[#345C32]" : "bg-zinc-400"}`}></span>
                        {razorpayActive ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-[#1E1E1E]">Razorpay Key ID</label>
                        <input
                          type="text"
                          value={razorpayKeyId}
                          onChange={(e) => setRazorpayKeyId(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-[#E4E8E3] bg-white text-[#1E1E1E] focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-[#1E1E1E]">Razorpay Key Secret</label>
                        <input
                          type="password"
                          value={razorpayKeySecret}
                          onChange={(e) => setRazorpayKeySecret(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-[#E4E8E3] bg-white text-[#1E1E1E] focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32]"
                        />
                      </div>
                      <div className="space-y-1 md:col-span-2">
                        <label className="text-xs font-bold text-[#1E1E1E]">Webhook Secret</label>
                        <input
                          type="password"
                          placeholder="Configure webhook secret for signature verification"
                          value={razorpayWebhookSecret}
                          onChange={(e) => setRazorpayWebhookSecret(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-[#E4E8E3] bg-white text-[#1E1E1E] placeholder:text-[#9AA0A6] focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32]"
                        />
                      </div>
                      <div className="space-y-1 md:col-span-2">
                        <label className="text-xs font-bold text-[#1E1E1E]">Webhook Forwarding target URL</label>
                        <input
                          type="text"
                          readOnly
                          value={`${typeof window !== "undefined" ? window.location.origin : ""}/api/v1/integrations/webhooks/razorpay`}
                          className="w-full px-3.5 py-2.5 text-xs font-mono font-bold rounded-xl border border-[#E4E8E3] bg-white text-[#345C32] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={razorpayActive}
                          onChange={(e) => setRazorpayActive(e.target.checked)}
                          className="accent-[#345C32] h-4 w-4 rounded cursor-pointer"
                        />
                        <span className="text-xs font-extrabold text-[#1E1E1E]">Enable Razorpay</span>
                      </label>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleTestConnection("razorpay", { key_id: razorpayKeyId, key_secret: razorpayKeySecret })}
                          disabled={testingProvider === "razorpay"}
                          className="px-3.5 py-2 rounded-xl border border-[#E4E8E3] bg-white text-xs font-bold text-[#345C32] hover:bg-[#F7F9F7] transition-all cursor-pointer"
                        >
                          {testingProvider === "razorpay" ? "Testing..." : "Test Connection"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateIntegration("razorpay", { key_id: razorpayKeyId, key_secret: razorpayKeySecret }, razorpayWebhookSecret, razorpayActive)}
                          disabled={savingProvider === "razorpay"}
                          className="px-4 py-2 rounded-xl bg-[#345C32] hover:bg-[#284926] text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
                        >
                          {savingProvider === "razorpay" ? "Saving..." : "Save Settings"}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Shiprocket Integration */}
                  <div className="p-6 rounded-2xl border border-[#E4E8E3] bg-[#F7F9F7] space-y-4 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Truck className="w-5 h-5 text-[#345C32]" />
                        <div>
                          <h4 className="text-sm font-extrabold text-[#1E1E1E]">Shiprocket Shipping</h4>
                          <p className="text-xs text-[#5F6368] font-semibold">Calculate rates, generate labels, and track shipments</p>
                        </div>
                      </div>
                      <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border ${
                        shiprocketActive ? "bg-[#EBFBF6] text-[#345C32] border-[#A7F0DD]" : "bg-zinc-100 text-[#5F6368] border-[#E4E8E3]"
                      }`}>
                        <span className={`w-2 h-2 rounded-full ${shiprocketActive ? "bg-[#345C32]" : "bg-zinc-400"}`}></span>
                        {shiprocketActive ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-[#1E1E1E]">Shiprocket Email</label>
                        <input
                          type="text"
                          value={shiprocketEmail}
                          onChange={(e) => setShiprocketEmail(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-[#E4E8E3] bg-white text-[#1E1E1E] focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-[#1E1E1E]">Shiprocket Password</label>
                        <input
                          type="password"
                          value={shiprocketPassword}
                          onChange={(e) => setShiprocketPassword(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-[#E4E8E3] bg-white text-[#1E1E1E] focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32]"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={shiprocketActive}
                          onChange={(e) => setShiprocketActive(e.target.checked)}
                          className="accent-[#345C32] h-4 w-4 rounded cursor-pointer"
                        />
                        <span className="text-xs font-extrabold text-[#1E1E1E]">Enable Shiprocket</span>
                      </label>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleTestConnection("shiprocket", { email: shiprocketEmail, password: shiprocketPassword })}
                          disabled={testingProvider === "shiprocket"}
                          className="px-3.5 py-2 rounded-xl border border-[#E4E8E3] bg-white text-xs font-bold text-[#345C32] hover:bg-[#F7F9F7] transition-all cursor-pointer"
                        >
                          {testingProvider === "shiprocket" ? "Testing..." : "Test Connection"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateIntegration("shiprocket", { email: shiprocketEmail, password: shiprocketPassword }, undefined, shiprocketActive)}
                          disabled={savingProvider === "shiprocket"}
                          className="px-4 py-2 rounded-xl bg-[#345C32] hover:bg-[#284926] text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
                        >
                          {savingProvider === "shiprocket" ? "Saving..." : "Save Settings"}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Delhivery Integration */}
                  <div className="p-6 rounded-2xl border border-[#E4E8E3] bg-[#F7F9F7] space-y-4 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Truck className="w-5 h-5 text-[#345C32]" />
                        <div>
                          <h4 className="text-sm font-extrabold text-[#1E1E1E]">Delhivery Logistics</h4>
                          <p className="text-xs text-[#5F6368] font-semibold">Enable direct express shipping integrations</p>
                        </div>
                      </div>
                      <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border ${
                        delhiveryActive ? "bg-[#EBFBF6] text-[#345C32] border-[#A7F0DD]" : "bg-zinc-100 text-[#5F6368] border-[#E4E8E3]"
                      }`}>
                        <span className={`w-2 h-2 rounded-full ${delhiveryActive ? "bg-[#345C32]" : "bg-zinc-400"}`}></span>
                        {delhiveryActive ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-[#1E1E1E]">Delhivery API Token</label>
                      <input
                        type="password"
                        value={delhiveryToken}
                        onChange={(e) => setDelhiveryToken(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-[#E4E8E3] bg-white text-[#1E1E1E] focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32]"
                      />
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={delhiveryActive}
                          onChange={(e) => setDelhiveryActive(e.target.checked)}
                          className="accent-[#345C32] h-4 w-4 rounded cursor-pointer"
                        />
                        <span className="text-xs font-extrabold text-[#1E1E1E]">Enable Delhivery</span>
                      </label>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleTestConnection("delhivery", { token: delhiveryToken })}
                          disabled={testingProvider === "delhivery"}
                          className="px-3.5 py-2 rounded-xl border border-[#E4E8E3] bg-white text-xs font-bold text-[#345C32] hover:bg-[#F7F9F7] transition-all cursor-pointer"
                        >
                          {testingProvider === "delhivery" ? "Testing..." : "Test Connection"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateIntegration("delhivery", { token: delhiveryToken }, undefined, delhiveryActive)}
                          disabled={savingProvider === "delhivery"}
                          className="px-4 py-2 rounded-xl bg-[#345C32] hover:bg-[#284926] text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
                        >
                          {savingProvider === "delhivery" ? "Saving..." : "Save Settings"}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Twilio SMS Integration */}
                  <div className="p-6 rounded-2xl border border-[#E4E8E3] bg-[#F7F9F7] space-y-4 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <MessageSquare className="w-5 h-5 text-[#345C32]" />
                        <div>
                          <h4 className="text-sm font-extrabold text-[#1E1E1E]">Twilio Communications</h4>
                          <p className="text-xs text-[#5F6368] font-semibold">Send automatic OTP verification codes and message triggers</p>
                        </div>
                      </div>
                      <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border ${
                        twilioActive ? "bg-[#EBFBF6] text-[#345C32] border-[#A7F0DD]" : "bg-zinc-100 text-[#5F6368] border-[#E4E8E3]"
                      }`}>
                        <span className={`w-2 h-2 rounded-full ${twilioActive ? "bg-[#345C32]" : "bg-zinc-400"}`}></span>
                        {twilioActive ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-[#1E1E1E]">Twilio Account SID</label>
                        <input
                          type="text"
                          value={twilioSid}
                          onChange={(e) => setTwilioSid(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-[#E4E8E3] bg-white text-[#1E1E1E] focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-[#1E1E1E]">Twilio Auth Token</label>
                        <input
                          type="password"
                          value={twilioToken}
                          onChange={(e) => setTwilioToken(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-[#E4E8E3] bg-white text-[#1E1E1E] focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-[#1E1E1E]">From Phone Number</label>
                        <input
                          type="text"
                          placeholder="+1234567890"
                          value={twilioFrom}
                          onChange={(e) => setTwilioFrom(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-[#E4E8E3] bg-white text-[#1E1E1E] placeholder:text-[#9AA0A6] focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32]"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={twilioActive}
                          onChange={(e) => setTwilioActive(e.target.checked)}
                          className="accent-[#345C32] h-4 w-4 rounded cursor-pointer"
                        />
                        <span className="text-xs font-extrabold text-[#1E1E1E]">Enable Twilio SMS</span>
                      </label>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleTestConnection("twilio", { account_sid: twilioSid, auth_token: twilioToken, from_number: twilioFrom })}
                          disabled={testingProvider === "twilio"}
                          className="px-3.5 py-2 rounded-xl border border-[#E4E8E3] bg-white text-xs font-bold text-[#345C32] hover:bg-[#F7F9F7] transition-all cursor-pointer"
                        >
                          {testingProvider === "twilio" ? "Testing..." : "Test Connection"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateIntegration("twilio", { account_sid: twilioSid, auth_token: twilioToken, from_number: twilioFrom }, undefined, twilioActive)}
                          disabled={savingProvider === "twilio"}
                          className="px-4 py-2 rounded-xl bg-[#345C32] hover:bg-[#284926] text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
                        >
                          {savingProvider === "twilio" ? "Saving..." : "Save Settings"}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Email Settings Integration */}
                  <div className="p-6 rounded-2xl border border-[#E4E8E3] bg-[#F7F9F7] space-y-4 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Mail className="w-5 h-5 text-[#345C32]" />
                        <div>
                          <h4 className="text-sm font-extrabold text-[#1E1E1E]">Email Delivery Settings</h4>
                          <p className="text-xs text-[#5F6368] font-semibold">Select active provider for customer transaction alerts</p>
                        </div>
                      </div>
                      <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border ${
                        emailActive ? "bg-[#EBFBF6] text-[#345C32] border-[#A7F0DD]" : "bg-zinc-100 text-[#5F6368] border-[#E4E8E3]"
                      }`}>
                        <span className={`w-2 h-2 rounded-full ${emailActive ? "bg-[#345C32]" : "bg-zinc-400"}`}></span>
                        {emailActive ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-[#1E1E1E]">Email Delivery Type</label>
                        <select
                          value={emailType}
                          onChange={(e) => setEmailType(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-[#E4E8E3] bg-white text-[#1E1E1E] focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32]"
                        >
                          <option value="smtp">Standard SMTP Server</option>
                          <option value="sendgrid">SendGrid Cloud Delivery</option>
                          <option value="mock">Simulated Mock Delivery</option>
                        </select>
                      </div>
                      <div className="space-y-1 md:col-span-2">
                        <label className="text-xs font-bold text-[#1E1E1E]">Sender Address (From)</label>
                        <input
                          type="email"
                          placeholder="noreply@mybrand.com"
                          value={emailSender}
                          onChange={(e) => setEmailSender(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-[#E4E8E3] bg-white text-[#1E1E1E] placeholder:text-[#9AA0A6] focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32]"
                        />
                      </div>
                    </div>

                    {emailType === "sendgrid" && (
                      <div className="space-y-1 animate-fade-in">
                        <label className="text-xs font-bold text-[#1E1E1E]">SendGrid API Key</label>
                        <input
                          type="password"
                          value={sendgridApiKey}
                          onChange={(e) => setSendgridApiKey(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-[#E4E8E3] bg-white text-[#1E1E1E] focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32]"
                        />
                      </div>
                    )}

                    {emailType === "smtp" && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in">
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-[#1E1E1E]">SMTP Host</label>
                          <input
                            type="text"
                            placeholder="smtp.mailtrap.io"
                            value={smtpHost}
                            onChange={(e) => setSmtpHost(e.target.value)}
                            className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-[#E4E8E3] bg-white text-[#1E1E1E] placeholder:text-[#9AA0A6] focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-[#1E1E1E]">SMTP Port</label>
                          <input
                            type="text"
                            placeholder="587"
                            value={smtpPort}
                            onChange={(e) => setSmtpPort(e.target.value)}
                            className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-[#E4E8E3] bg-white text-[#1E1E1E] placeholder:text-[#9AA0A6] focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-[#1E1E1E]">SMTP Username</label>
                          <input
                            type="text"
                            value={smtpUsername}
                            onChange={(e) => setSmtpUsername(e.target.value)}
                            className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-[#E4E8E3] bg-white text-[#1E1E1E] focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-[#1E1E1E]">SMTP Password</label>
                          <input
                            type="password"
                            value={smtpPassword}
                            onChange={(e) => setSmtpPassword(e.target.value)}
                            className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-[#E4E8E3] bg-white text-[#1E1E1E] focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32]"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="flex items-center gap-2 cursor-pointer pt-2">
                            <input
                              type="checkbox"
                              checked={smtpUseTls}
                              onChange={(e) => setSmtpUseTls(e.target.checked)}
                              className="accent-[#345C32] h-4 w-4 rounded cursor-pointer"
                            />
                            <span className="text-xs font-extrabold text-[#1E1E1E]">Use SSL/TLS Connection</span>
                          </label>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={emailActive}
                          onChange={(e) => setEmailActive(e.target.checked)}
                          className="accent-[#345C32] h-4 w-4 rounded cursor-pointer"
                        />
                        <span className="text-xs font-extrabold text-[#1E1E1E]">Enable Email Delivery</span>
                      </label>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleTestConnection("email", {
                            type: emailType,
                            sender: emailSender,
                            host: smtpHost,
                            port: smtpPort,
                            username: smtpUsername,
                            password: smtpPassword,
                            use_tls: smtpUseTls,
                            api_key: sendgridApiKey
                          })}
                          disabled={testingProvider === "email"}
                          className="px-3.5 py-2 rounded-xl border border-[#E4E8E3] bg-white text-xs font-bold text-[#345C32] hover:bg-[#F7F9F7] transition-all cursor-pointer"
                        >
                          {testingProvider === "email" ? "Testing..." : "Test Connection"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateIntegration("email", {
                            type: emailType,
                            sender: emailSender,
                            host: smtpHost,
                            port: smtpPort,
                            username: smtpUsername,
                            password: smtpPassword,
                            use_tls: smtpUseTls,
                            api_key: sendgridApiKey
                          }, undefined, emailActive)}
                          disabled={savingProvider === "email"}
                          className="px-4 py-2 rounded-xl bg-[#345C32] hover:bg-[#284926] text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
                        >
                          {savingProvider === "email" ? "Saving..." : "Save Settings"}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Google Integration */}
                  <div className="p-6 rounded-2xl border border-[#E4E8E3] bg-[#F7F9F7] space-y-4 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Globe className="w-5 h-5 text-[#345C32]" />
                        <div>
                          <h4 className="text-sm font-extrabold text-[#1E1E1E]">Google OAuth login</h4>
                          <p className="text-xs text-[#5F6368] font-semibold">Allow customers to register and authenticate via Google Account</p>
                        </div>
                      </div>
                      <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border ${
                        googleActive ? "bg-[#EBFBF6] text-[#345C32] border-[#A7F0DD]" : "bg-zinc-100 text-[#5F6368] border-[#E4E8E3]"
                      }`}>
                        <span className={`w-2 h-2 rounded-full ${googleActive ? "bg-[#345C32]" : "bg-zinc-400"}`}></span>
                        {googleActive ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-[#1E1E1E]">Google Client ID</label>
                        <input
                          type="text"
                          value={googleClientId}
                          onChange={(e) => setGoogleClientId(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-[#E4E8E3] bg-white text-[#1E1E1E] focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-[#1E1E1E]">Google Client Secret</label>
                        <input
                          type="password"
                          value={googleClientSecret}
                          onChange={(e) => setGoogleClientSecret(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-[#E4E8E3] bg-white text-[#1E1E1E] focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32]"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={googleActive}
                          onChange={(e) => setGoogleActive(e.target.checked)}
                          className="accent-[#345C32] h-4 w-4 rounded cursor-pointer"
                        />
                        <span className="text-xs font-extrabold text-[#1E1E1E]">Enable Google Login</span>
                      </label>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleTestConnection("google", { client_id: googleClientId, client_secret: googleClientSecret })}
                          disabled={testingProvider === "google"}
                          className="px-3.5 py-2 rounded-xl border border-[#E4E8E3] bg-white text-xs font-bold text-[#345C32] hover:bg-[#F7F9F7] transition-all cursor-pointer"
                        >
                          {testingProvider === "google" ? "Testing..." : "Test Connection"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateIntegration("google", { client_id: googleClientId, client_secret: googleClientSecret }, undefined, googleActive)}
                          disabled={savingProvider === "google"}
                          className="px-4 py-2 rounded-xl bg-[#345C32] hover:bg-[#284926] text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
                        >
                          {savingProvider === "google" ? "Saving..." : "Save Settings"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
