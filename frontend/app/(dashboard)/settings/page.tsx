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

  const { user } = useAuth();
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [phoneSuccess, setPhoneSuccess] = useState<string | null>(null);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);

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
    if (user?.phone) {
      setPhone(user.phone);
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

  const fetchIntegrations = async () => {
    try {
      const { data } = await api.get("/integrations", {
        headers: { "X-Tenant-ID": getStoredTenantId() || "default" }
      });
      setIntegrations(data);
      
      const rp = data.find((i: any) => i.provider === "razorpay");
      if (rp) {
        setRazorpayKeyId(rp.masked_credentials.key_id || "");
        setRazorpayKeySecret(rp.masked_credentials.key_secret || "");
        setRazorpayWebhookSecret(rp.webhook_configured ? "••••••••" : "");
        setRazorpayActive(rp.is_active);
      }
      const tw = data.find((i: any) => i.provider === "twilio");
      if (tw) {
        setTwilioSid(tw.masked_credentials.account_sid || "");
        setTwilioToken(tw.masked_credentials.auth_token || "");
        setTwilioFrom(tw.masked_credentials.from_number || "");
        setTwilioActive(tw.is_active);
      }
      const em = data.find((i: any) => i.provider === "email");
      if (em) {
        setEmailType(em.masked_credentials.type || "smtp");
        setEmailSender(em.masked_credentials.sender || "");
        setSmtpHost(em.masked_credentials.host || "");
        setSmtpPort(em.masked_credentials.port || "587");
        setSmtpUsername(em.masked_credentials.username || "");
        setSmtpPassword(em.masked_credentials.password || "");
        setSmtpUseTls(em.masked_credentials.use_tls !== "False");
        setSendgridApiKey(em.masked_credentials.api_key || "");
        setEmailActive(em.is_active);
      }
      const sr = data.find((i: any) => i.provider === "shiprocket");
      if (sr) {
        setShiprocketEmail(sr.masked_credentials.email || "");
        setShiprocketPassword(sr.masked_credentials.password || "");
        setShiprocketActive(sr.is_active);
      }
      const dv = data.find((i: any) => i.provider === "delhivery");
      if (dv) {
        setDelhiveryToken(dv.masked_credentials.token || "");
        setDelhiveryActive(dv.is_active);
      }
      const gg = data.find((i: any) => i.provider === "google");
      if (gg) {
        setGoogleClientId(gg.masked_credentials.client_id || "");
        setGoogleClientSecret(gg.masked_credentials.client_secret || "");
        setGoogleActive(gg.is_active);
      }
    } catch (err) {
      console.error("Failed to load integrations", err);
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
      <div>
        <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
          System Settings
        </h2>
        <p className="text-zinc-500 dark:text-zinc-400 font-medium">
          Customize tenant properties, credentials, outbound webhooks, and communication routes.
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Navigation Tabs */}
        <div className="w-full lg:w-64 flex flex-row lg:flex-col gap-1 p-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-900 rounded-2xl overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold tracking-wide transition-all whitespace-nowrap lg:w-full ${
                  isActive
                    ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/10"
                    : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-850/50"
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.name}
              </button>
            );
          })}
        </div>

        {/* Settings Panel Content */}
        <div className="flex-1 w-full p-6 md:p-8 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-900 rounded-2xl space-y-6">
          {activeTab === "tenant" && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold text-zinc-900 dark:text-white">Tenant Organization</h3>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">Configure global parameters for your organization tenant</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">Organization Name</label>
                  <input
                    type="text"
                    defaultValue="StoreReady Inc."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:focus:ring-indigo-500/20 text-sm font-medium"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">Tenant Slug</label>
                  <input
                    type="text"
                    defaultValue="storeready-inc"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:focus:ring-indigo-500/20 text-sm font-medium"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">Billing Currency</label>
                  <select 
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:focus:ring-indigo-500/20 text-sm font-medium"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="INR">INR (₹)</option>
                    <option value="EUR">EUR (€)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end pt-6 border-t border-zinc-150 dark:border-zinc-800">
                <button 
                  onClick={handleSaveTenantSettings}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-lg shadow-indigo-600/10 transition-colors"
                >
                  <Save className="w-4 h-4" /> Save Tenant Settings
                </button>
              </div>
            </div>
          )}

          {activeTab === "account" && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold text-zinc-900 dark:text-white">Account Details</h3>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">Manage your profile credentials and password</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">Full Name</label>
                  <input
                    type="text"
                    defaultValue={user?.full_name || "Vanya Kumari"}
                    readOnly
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 focus:outline-none text-sm font-medium text-zinc-500"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">Email Address</label>
                  <input
                    type="email"
                    defaultValue={user?.email || "vanyakumari6303@gmail.com"}
                    readOnly
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 focus:outline-none text-sm font-medium text-zinc-500"
                  />
                </div>
                
                <div className="space-y-2 md:col-span-2">
                  <label className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">Tenant ID</label>
                  <div className="relative flex items-center max-w-md">
                    <input
                      type="text"
                      value={tenantId}
                      readOnly
                      className="w-full pl-3.5 pr-20 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 focus:outline-none text-sm font-mono text-zinc-500 dark:text-zinc-400 select-all"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(tenantId);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      }}
                      className="absolute right-2 px-3 py-1.5 rounded-lg bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-xs font-semibold text-zinc-700 dark:text-zinc-300 transition-colors"
                    >
                      {copied ? "Copied!" : "Copy"}
                    </button>
                  </div>
                </div>

                <div className="space-y-4 md:col-span-2 p-5 rounded-2xl border border-zinc-150 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/20">
                  <div className="flex items-center gap-2">
                    <Phone className="w-5 h-5 text-indigo-650 dark:text-indigo-400" />
                    <div>
                      <h4 className="text-sm font-bold text-zinc-900 dark:text-white">Mobile Number Verification</h4>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">Secure your StoreReady account with phone SMS verification</p>
                    </div>
                  </div>

                  {phoneError && (
                    <div className="p-3.5 rounded-xl border border-red-200 bg-red-50 dark:border-red-950/40 dark:bg-red-950/10 text-xs font-semibold text-red-600 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                      <span>{phoneError}</span>
                    </div>
                  )}

                  {phoneSuccess && (
                    <div className="p-3.5 rounded-xl border border-green-200 bg-green-50 dark:border-green-950/40 dark:bg-green-950/10 text-xs font-semibold text-green-600 flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" />
                      <span>{phoneSuccess}</span>
                    </div>
                  )}

                  {user?.phone ? (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-green-150 bg-green-50/20 dark:border-green-900/30 dark:bg-green-950/10">
                      <div className="space-y-1">
                        <span className="text-[10px] uppercase font-black text-green-600 tracking-wider">Verified Mobile Number</span>
                        <p className="text-sm font-mono text-zinc-850 dark:text-zinc-200 font-bold">{user.phone}</p>
                      </div>
                      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400 text-xs font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-550 uppercase tracking-wider">Phone Number (E.164 Format)</label>
                          <input
                            type="text"
                            placeholder="+919876543210"
                            disabled={otpSent || sendingOtp || verifyingOtp}
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:focus:ring-indigo-500/20 text-sm font-semibold"
                          />
                        </div>

                        {otpSent && (
                          <div className="space-y-1.5 animate-fade-in">
                            <label className="text-xs font-bold text-zinc-550 uppercase tracking-wider">6-Digit OTP Code</label>
                            <input
                              type="text"
                              maxLength={6}
                              placeholder="123456"
                              disabled={verifyingOtp}
                              value={otp}
                              onChange={(e) => setOtp(e.target.value)}
                              className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:focus:ring-indigo-500/20 text-sm font-semibold tracking-widest text-center"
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
                            className="px-4 py-2.5 rounded-xl bg-indigo-650 hover:bg-indigo-700 text-white text-xs font-bold shadow-md transition-colors disabled:opacity-60"
                          >
                            {sendingOtp ? "Sending SMS..." : "Send Verification SMS"}
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={handleVerifyOtp}
                              disabled={verifyingOtp || otp.length !== 6}
                              className="px-4 py-2.5 rounded-xl bg-green-650 hover:bg-green-700 text-white text-xs font-bold shadow-md transition-colors disabled:opacity-60"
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
                              className="px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-850 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 text-xs font-bold transition-colors"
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
                <h3 className="text-lg font-bold text-zinc-900 dark:text-white">Notification Preferences</h3>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">Configure outbound alerting options for staff and customers</p>
              </div>

              <div className="space-y-4">
                {[
                  { name: "Email Alerts", desc: "Send summary emails on low stock alerts and orders.", defaultChecked: true },
                  { name: "SMS Delivery Updates", desc: "Notify customers via SMS on label creation.", defaultChecked: false },
                  { name: "Slack Real-time Webhooks", desc: "Post logs to your slack workspace directly.", defaultChecked: true },
                ].map((item, idx) => (
                  <label key={idx} className="flex items-start gap-4 p-4 rounded-xl border border-zinc-150 dark:border-zinc-800/80 hover:bg-zinc-50/50 dark:hover:bg-zinc-950/20 cursor-pointer">
                    <input type="checkbox" defaultChecked={item.defaultChecked} className="mt-1 accent-indigo-600 h-4.5 w-4.5 rounded" />
                    <div>
                      <p className="text-sm font-semibold text-zinc-900 dark:text-white">{item.name}</p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">{item.desc}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}

          {activeTab === "keys" && (
            <div className="space-y-8">
              <div>
                <h3 className="text-lg font-bold text-zinc-900 dark:text-white">API Credentials & Keys</h3>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">Integrate credentials for secure external checkout providers and integrations.</p>
              </div>

              {loadingIntegrations ? (
                <div className="flex items-center justify-center py-10 gap-2 text-sm text-zinc-500">
                  <RefreshCw className="w-5 h-5 animate-spin" /> Loading configurations...
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Razorpay Integration */}
                  <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <CreditCard className="w-5 h-5 text-blue-500" />
                        <div>
                          <h4 className="text-sm font-bold text-zinc-900 dark:text-white">Razorpay Payments</h4>
                          <p className="text-xs text-zinc-500">Process secure credit cards and UPI checkouts</p>
                        </div>
                      </div>
                      <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${
                        razorpayActive ? "bg-green-100 text-green-800 dark:bg-green-950/30 dark:text-green-400" : "bg-zinc-100 text-zinc-650 dark:bg-zinc-900 dark:text-zinc-505"
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${razorpayActive ? "bg-green-500" : "bg-zinc-400"}`}></span>
                        {razorpayActive ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Razorpay Key ID</label>
                        <input
                          type="text"
                          value={razorpayKeyId}
                          onChange={(e) => setRazorpayKeyId(e.target.value)}
                          className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Razorpay Key Secret</label>
                        <input
                          type="password"
                          value={razorpayKeySecret}
                          onChange={(e) => setRazorpayKeySecret(e.target.value)}
                          className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1 md:col-span-2">
                        <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Webhook Secret</label>
                        <input
                          type="password"
                          placeholder="Configure webhook secret for signature verification"
                          value={razorpayWebhookSecret}
                          onChange={(e) => setRazorpayWebhookSecret(e.target.value)}
                          className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1 md:col-span-2">
                        <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Webhook Forwarding target URL</label>
                        <input
                          type="text"
                          readOnly
                          value={`${typeof window !== "undefined" ? window.location.origin : ""}/api/v1/integrations/webhooks/razorpay`}
                          className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-zinc-100 dark:bg-zinc-900 text-zinc-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={razorpayActive}
                          onChange={(e) => setRazorpayActive(e.target.checked)}
                          className="accent-indigo-650"
                        />
                        <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-350">Enable Razorpay</span>
                      </label>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleTestConnection("razorpay", { key_id: razorpayKeyId, key_secret: razorpayKeySecret })}
                          disabled={testingProvider === "razorpay"}
                          className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-bold text-zinc-650 hover:bg-zinc-50 transition-colors"
                        >
                          {testingProvider === "razorpay" ? "Testing..." : "Test Connection"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateIntegration("razorpay", { key_id: razorpayKeyId, key_secret: razorpayKeySecret }, razorpayWebhookSecret, razorpayActive)}
                          disabled={savingProvider === "razorpay"}
                          className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-750 text-white text-xs font-bold transition-colors"
                        >
                          {savingProvider === "razorpay" ? "Saving..." : "Save Settings"}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Shiprocket Integration */}
                  <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Truck className="w-5 h-5 text-purple-500" />
                        <div>
                          <h4 className="text-sm font-bold text-zinc-900 dark:text-white">Shiprocket Shipping</h4>
                          <p className="text-xs text-zinc-500">Calculate rates, generate labels, and track shipments</p>
                        </div>
                      </div>
                      <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${
                        shiprocketActive ? "bg-green-100 text-green-800 dark:bg-green-950/30 dark:text-green-400" : "bg-zinc-100 text-zinc-650 dark:bg-zinc-900 dark:text-zinc-505"
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${shiprocketActive ? "bg-green-500" : "bg-zinc-400"}`}></span>
                        {shiprocketActive ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Shiprocket Email</label>
                        <input
                          type="text"
                          value={shiprocketEmail}
                          onChange={(e) => setShiprocketEmail(e.target.value)}
                          className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Shiprocket Password</label>
                        <input
                          type="password"
                          value={shiprocketPassword}
                          onChange={(e) => setShiprocketPassword(e.target.value)}
                          className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={shiprocketActive}
                          onChange={(e) => setShiprocketActive(e.target.checked)}
                          className="accent-indigo-650"
                        />
                        <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-355">Enable Shiprocket</span>
                      </label>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleTestConnection("shiprocket", { email: shiprocketEmail, password: shiprocketPassword })}
                          disabled={testingProvider === "shiprocket"}
                          className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-bold text-zinc-650 hover:bg-zinc-50 transition-colors"
                        >
                          {testingProvider === "shiprocket" ? "Testing..." : "Test Connection"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateIntegration("shiprocket", { email: shiprocketEmail, password: shiprocketPassword }, undefined, shiprocketActive)}
                          disabled={savingProvider === "shiprocket"}
                          className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-750 text-white text-xs font-bold transition-colors"
                        >
                          {savingProvider === "shiprocket" ? "Saving..." : "Save Settings"}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Delhivery Integration */}
                  <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Truck className="w-5 h-5 text-orange-500" />
                        <div>
                          <h4 className="text-sm font-bold text-zinc-900 dark:text-white">Delhivery Logistics</h4>
                          <p className="text-xs text-zinc-500">Enable direct express shipping integrations</p>
                        </div>
                      </div>
                      <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${
                        delhiveryActive ? "bg-green-100 text-green-800 dark:bg-green-950/30 dark:text-green-400" : "bg-zinc-100 text-zinc-650 dark:bg-zinc-900 dark:text-zinc-505"
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${delhiveryActive ? "bg-green-500" : "bg-zinc-400"}`}></span>
                        {delhiveryActive ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Delhivery API Token</label>
                      <input
                        type="password"
                        value={delhiveryToken}
                        onChange={(e) => setDelhiveryToken(e.target.value)}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={delhiveryActive}
                          onChange={(e) => setDelhiveryActive(e.target.checked)}
                          className="accent-indigo-650"
                        />
                        <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-350">Enable Delhivery</span>
                      </label>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleTestConnection("delhivery", { token: delhiveryToken })}
                          disabled={testingProvider === "delhivery"}
                          className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-bold text-zinc-650 hover:bg-zinc-50 transition-colors"
                        >
                          {testingProvider === "delhivery" ? "Testing..." : "Test Connection"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateIntegration("delhivery", { token: delhiveryToken }, undefined, delhiveryActive)}
                          disabled={savingProvider === "delhivery"}
                          className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-750 text-white text-xs font-bold transition-colors"
                        >
                          {savingProvider === "delhivery" ? "Saving..." : "Save Settings"}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Twilio SMS Integration */}
                  <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <MessageSquare className="w-5 h-5 text-red-500" />
                        <div>
                          <h4 className="text-sm font-bold text-zinc-900 dark:text-white">Twilio Communications</h4>
                          <p className="text-xs text-zinc-500">Send automatic OTP verification codes and message triggers</p>
                        </div>
                      </div>
                      <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${
                        twilioActive ? "bg-green-100 text-green-800 dark:bg-green-950/30 dark:text-green-400" : "bg-zinc-100 text-zinc-650 dark:bg-zinc-900 dark:text-zinc-505"
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${twilioActive ? "bg-green-500" : "bg-zinc-400"}`}></span>
                        {twilioActive ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Twilio Account SID</label>
                        <input
                          type="text"
                          value={twilioSid}
                          onChange={(e) => setTwilioSid(e.target.value)}
                          className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Twilio Auth Token</label>
                        <input
                          type="password"
                          value={twilioToken}
                          onChange={(e) => setTwilioToken(e.target.value)}
                          className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">From Phone Number</label>
                        <input
                          type="text"
                          placeholder="+1234567890"
                          value={twilioFrom}
                          onChange={(e) => setTwilioFrom(e.target.value)}
                          className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={twilioActive}
                          onChange={(e) => setTwilioActive(e.target.checked)}
                          className="accent-indigo-650"
                        />
                        <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-350">Enable Twilio SMS</span>
                      </label>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleTestConnection("twilio", { account_sid: twilioSid, auth_token: twilioToken, from_number: twilioFrom })}
                          disabled={testingProvider === "twilio"}
                          className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-bold text-zinc-650 hover:bg-zinc-50 transition-colors"
                        >
                          {testingProvider === "twilio" ? "Testing..." : "Test Connection"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateIntegration("twilio", { account_sid: twilioSid, auth_token: twilioToken, from_number: twilioFrom }, undefined, twilioActive)}
                          disabled={savingProvider === "twilio"}
                          className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-750 text-white text-xs font-bold transition-colors"
                        >
                          {savingProvider === "twilio" ? "Saving..." : "Save Settings"}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Email Settings Integration */}
                  <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Mail className="w-5 h-5 text-indigo-500" />
                        <div>
                          <h4 className="text-sm font-bold text-zinc-900 dark:text-white">Email Delivery Settings</h4>
                          <p className="text-xs text-zinc-500">Select active provider for customer transaction alerts</p>
                        </div>
                      </div>
                      <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${
                        emailActive ? "bg-green-100 text-green-800 dark:bg-green-950/30 dark:text-green-400" : "bg-zinc-100 text-zinc-650 dark:bg-zinc-900 dark:text-zinc-505"
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${emailActive ? "bg-green-500" : "bg-zinc-400"}`}></span>
                        {emailActive ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Email Delivery Type</label>
                        <select
                          value={emailType}
                          onChange={(e) => setEmailType(e.target.value)}
                          className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 focus:outline-none"
                        >
                          <option value="smtp">Standard SMTP Server</option>
                          <option value="sendgrid">SendGrid Cloud Delivery</option>
                          <option value="mock">Simulated Mock Delivery</option>
                        </select>
                      </div>
                      <div className="space-y-1 md:col-span-2">
                        <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Sender Address (From)</label>
                        <input
                          type="email"
                          placeholder="noreply@mybrand.com"
                          value={emailSender}
                          onChange={(e) => setEmailSender(e.target.value)}
                          className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 focus:outline-none"
                        />
                      </div>
                    </div>

                    {emailType === "sendgrid" && (
                      <div className="space-y-1 animate-fade-in">
                        <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">SendGrid API Key</label>
                        <input
                          type="password"
                          value={sendgridApiKey}
                          onChange={(e) => setSendgridApiKey(e.target.value)}
                          className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 focus:outline-none"
                        />
                      </div>
                    )}

                    {emailType === "smtp" && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in">
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">SMTP Host</label>
                          <input
                            type="text"
                            placeholder="smtp.mailtrap.io"
                            value={smtpHost}
                            onChange={(e) => setSmtpHost(e.target.value)}
                            className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 focus:outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">SMTP Port</label>
                          <input
                            type="text"
                            placeholder="587"
                            value={smtpPort}
                            onChange={(e) => setSmtpPort(e.target.value)}
                            className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 focus:outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">SMTP Username</label>
                          <input
                            type="text"
                            value={smtpUsername}
                            onChange={(e) => setSmtpUsername(e.target.value)}
                            className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 focus:outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">SMTP Password</label>
                          <input
                            type="password"
                            value={smtpPassword}
                            onChange={(e) => setSmtpPassword(e.target.value)}
                            className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 focus:outline-none"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="flex items-center gap-2 cursor-pointer pt-2">
                            <input
                              type="checkbox"
                              checked={smtpUseTls}
                              onChange={(e) => setSmtpUseTls(e.target.checked)}
                              className="accent-indigo-650"
                            />
                            <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-350">Use SSL/TLS Connection</span>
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
                          className="accent-indigo-650"
                        />
                        <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-350">Enable Email Delivery</span>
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
                          className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-bold text-zinc-650 hover:bg-zinc-50 transition-colors"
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
                          className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-750 text-white text-xs font-bold transition-colors"
                        >
                          {savingProvider === "email" ? "Saving..." : "Save Settings"}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Google Integration */}
                  <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Globe className="w-5 h-5 text-green-500" />
                        <div>
                          <h4 className="text-sm font-bold text-zinc-900 dark:text-white">Google OAuth login</h4>
                          <p className="text-xs text-zinc-500">Allow customers to register and authenticate via Google Account</p>
                        </div>
                      </div>
                      <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${
                        googleActive ? "bg-green-100 text-green-800 dark:bg-green-950/30 dark:text-green-400" : "bg-zinc-100 text-zinc-650 dark:bg-zinc-900 dark:text-zinc-505"
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${googleActive ? "bg-green-500" : "bg-zinc-400"}`}></span>
                        {googleActive ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Google Client ID</label>
                        <input
                          type="text"
                          value={googleClientId}
                          onChange={(e) => setGoogleClientId(e.target.value)}
                          className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Google Client Secret</label>
                        <input
                          type="password"
                          value={googleClientSecret}
                          onChange={(e) => setGoogleClientSecret(e.target.value)}
                          className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={googleActive}
                          onChange={(e) => setGoogleActive(e.target.checked)}
                          className="accent-indigo-650"
                        />
                        <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-350">Enable Google Login</span>
                      </label>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleTestConnection("google", { client_id: googleClientId, client_secret: googleClientSecret })}
                          disabled={testingProvider === "google"}
                          className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-bold text-zinc-650 hover:bg-zinc-50 transition-colors"
                        >
                          {testingProvider === "google" ? "Testing..." : "Test Connection"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateIntegration("google", { client_id: googleClientId, client_secret: googleClientSecret }, undefined, googleActive)}
                          disabled={savingProvider === "google"}
                          className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-750 text-white text-xs font-bold transition-colors"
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
