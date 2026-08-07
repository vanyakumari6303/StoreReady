"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Building, Shield, Bell, Key, Save, CheckCircle, AlertCircle, Loader2, Wifi, RotateCcw } from "lucide-react";
import { api } from "@/lib/api/client";
import { PROVIDER_LABELS } from "@/lib/api/integrations";

type IntegrationStatus = {
  provider: string;
  is_active: boolean;
  credentials_configured: boolean;
  webhook_configured: boolean;
  masked_credentials: Record<string, string>;
};

type CredentialField = {
  label: string;
  type: "text" | "password" | "email";
  placeholder: string;
  key: string;
};

const PROVIDER_FIELDS: Record<string, CredentialField[]> = {
  razorpay: [
    { label: "Key ID", type: "text", placeholder: "rzp_test_xxxxxxxxxxxx", key: "key_id" },
    { label: "Key Secret", type: "password", placeholder: "••••••••••••••••", key: "key_secret" },
    { label: "Webhook Secret", type: "password", placeholder: "••••••••••••••••", key: "webhook_secret" },
  ],
  shiprocket: [
    { label: "Email", type: "text", placeholder: "user@example.com", key: "email" },
    { label: "Password", type: "password", placeholder: "••••••••••••••••", key: "password" },
    { label: "Webhook Secret", type: "password", placeholder: "••••••••••••••••", key: "webhook_secret" },
  ],
  delhivery: [
    { label: "Token", type: "password", placeholder: "••••••••••••••••••••••••", key: "token" },
    { label: "Webhook Secret", type: "password", placeholder: "••••••••••••••••", key: "webhook_secret" },
  ],
  twilio: [
    { label: "Account SID", type: "text", placeholder: "ACxxxxxxxxxxxxxxxxxxxx", key: "account_sid" },
    { label: "Auth Token", type: "password", placeholder: "••••••••••••••••", key: "auth_token" },
    { label: "From Number", type: "text", placeholder: "+1234567890", key: "from_number" },
    { label: "Webhook Secret", type: "password", placeholder: "••••••••••••••••", key: "webhook_secret" },
  ],
  google: [
    { label: "Client ID", type: "text", placeholder: "xxxxxxxxxx-xxxxxxxxxxxx.apps.googleusercontent.com", key: "client_id" },
    { label: "Client Secret", type: "password", placeholder: "••••••••••••••••••••", key: "client_secret" },
    { label: "Webhook Secret", type: "password", placeholder: "••••••••••••••••", key: "webhook_secret" },
  ],
  email: [
    { label: "Type", type: "text", placeholder: "sendgrid | smtp | mock", key: "type" },
    { label: "API Key / Username", type: "password", placeholder: "••••••••••••••••", key: "api_key" },
    { label: "Sender Email", type: "email", placeholder: "sender@example.com", key: "sender" },
    { label: "SMTP Host", type: "text", placeholder: "smtp.example.com", key: "host" },
    { label: "SMTP Port", type: "text", placeholder: "587", key: "port" },
    { label: "SMTP Password", type: "password", placeholder: "••••••••••••••••", key: "password" },
    { label: "Use TLS", type: "text", placeholder: "true | false", key: "use_tls" },
    { label: "Webhook Secret", type: "password", placeholder: "••••••••••••••••", key: "webhook_secret" },
  ],
};

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState("tenant");
  const [currency, setCurrency] = useState("INR");
  const [integrations, setIntegrations] = useState<IntegrationStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [testing, setTesting] = useState<string | null>(null);
  const [rotating, setRotating] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, { success: boolean; message: string }>>({});
  const [formData, setFormData] = useState<Record<string, Record<string, string>>>({});
  const [activeProvider, setActiveProvider] = useState<string | null>(null);

  const fetchIntegrations = useCallback(async () => {
    try {
      const res = await api.get<IntegrationStatus[]>("/integrations");
      setIntegrations(res.data);
    } catch (e) {
      console.error("Failed to fetch integrations:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchIntegrations();
  }, [fetchIntegrations]);

  const getIntegration = (provider: string) => integrations.find(i => i.provider === provider);

  const getFields = (provider: string): CredentialField[] => PROVIDER_FIELDS[provider] || [];

  const mergeWithMasked = (provider: string, creds: Record<string, string>) => {
    const existing = getIntegration(provider);
    if (!existing || !existing.masked_credentials) return creds;
    const merged = { ...creds };
    Object.keys(merged).forEach(k => {
      if (merged[k]?.includes("••••") && existing.masked_credentials[k]) {
        merged[k] = existing.masked_credentials[k];
      }
    });
    return merged;
  };

  const handleInputChange = (provider: string, key: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [provider]: { ...prev[provider], [key]: value }
    }));
  };

  const handleSaveIntegration = async (provider: string) => {
    setSaving(provider);
    try {
      const creds = mergeWithMasked(provider, formData[provider] || {});
      await api.put(`/integrations/${provider}`, {
        credentials: creds,
        is_active: true
      });
      await fetchIntegrations();
      alert(`${PROVIDER_LABELS[provider]} saved successfully`);
    } catch (e: unknown) {
      const err = e as { response?: { data?: { detail?: string } }; message?: string };
      alert(`Failed to save: ${err.response?.data?.detail || err.message}`);
    } finally {
      setSaving(null);
    }
  };

const handleTestConnection = async (provider: string) => {
    setTesting(provider);
    try {
      const creds = mergeWithMasked(provider, formData[provider] || {});
      const res = await api.post(`/integrations/${provider}/test-connection`, { credentials: creds });
      setTestResults(prev => ({ ...prev, [provider]: { success: true, message: res.data.message } }));
    } catch (e: unknown) {
      const err = e as { response?: { data?: { detail?: string } }; message?: string };
      setTestResults(prev => ({ ...prev, [provider]: { success: false, message: err.response?.data?.detail || err.message || "Connection test failed" } }));
    } finally {
      setTesting(null);
    }
  };

  const handleRotateWebhookSecret = async (provider: string) => {
    if (provider !== "razorpay") return;
    setRotating(provider);
    try {
      const res = await api.post(`/integrations/razorpay/webhook/secret/rotate`, { webhook_id: formData[provider]?.webhook_id || "" });
      alert(`Webhook secret rotated successfully. New secret: ${res.data.new_secret}`);
      await fetchIntegrations();
    } catch (e: unknown) {
      const err = e as { response?: { data?: { detail?: string } }; message?: string };
      alert(`Failed to rotate secret: ${err.response?.data?.detail || err.message}`);
    } finally {
      setRotating(null);
    }
  };

  const renderProviderCard = (provider: string) => {
    const integration = getIntegration(provider);
    const fields = getFields(provider);
    const isConfigured = integration?.credentials_configured;
    const isActive = integration?.is_active;
    const hasWebhook = integration?.webhook_configured;
    const testResult = testResults[provider];
    const creds = formData[provider] || integration?.masked_credentials || {};

    return (
      <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 bg-white dark:bg-zinc-950">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={`w-2 h-2 rounded-full ${isActive ? "bg-green-500" : "bg-zinc-400"}`} />
            <h4 className="font-semibold text-zinc-900 dark:text-white">{PROVIDER_LABELS[provider]}</h4>
            {isConfigured && (
              <span className="text-xs px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-full">
                Configured
              </span>
            )}
            {!isConfigured && (
              <span className="text-xs px-2 py-0.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 rounded-full">
                Not Configured
              </span>
            )}
            {hasWebhook && (
              <span className="text-xs px-2 py-0.5 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 rounded-full">
                Webhook Set
              </span>
            )}
          </div>
          <button
            onClick={() => setActiveProvider(activeProvider === provider ? null : provider)}
            className="text-sm text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
          >
            {activeProvider === provider ? "Hide" : "Configure"}
          </button>
        </div>

        {activeProvider === provider && (
          <div className="space-y-3 mt-4 pt-4 border-t border-zinc-150 dark:border-zinc-800">
            {fields.map(field => (
              <div key={field.key} className="space-y-1">
                <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">{field.label}</label>
                <input
                  type={field.type}
                  placeholder={field.placeholder}
                  value={creds[field.key] || ""}
                  onChange={(e) => handleInputChange(provider, field.key, e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm font-mono"
                />
              </div>
            ))}

            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={() => handleSaveIntegration(provider)}
                disabled={saving === provider}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {saving === provider ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save
              </button>
              <button
                onClick={() => handleTestConnection(provider)}
                disabled={testing === provider || !isConfigured}
                className="px-4 py-2 rounded-lg border border-zinc-300 dark:border-zinc-600 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {testing === provider ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wifi className="w-4 h-4" />}
                Test Connection
              </button>
              {testResult && (
                <span className={`text-xs font-medium flex items-center gap-1 ${testResult.success ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>
                  {testResult.success ? <CheckCircle className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                  {testResult.message}
                </span>
              )}
              {provider === "razorpay" && hasWebhook && (
                <button
                  onClick={() => handleRotateWebhookSecret(provider)}
                  disabled={rotating === provider}
                  className="px-4 py-2 rounded-lg border border-amber-300 dark:border-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/20 text-amber-700 dark:text-amber-300 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {rotating === provider ? <Loader2 className="w-4 h-4 animate-spin" /> : <RotateCcw className="w-4 h-4" />}
                  Rotate Secret
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      setCurrency(localStorage.getItem("storeready_currency") || "INR");
    }
  }, []);

  const handleSave = () => {
    if (typeof window !== "undefined") {
      localStorage.setItem("storeready_currency", currency);
      window.location.reload();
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
      <div>
        <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
          System Settings
        </h2>
        <p className="text-zinc-500 dark:text-zinc-400 font-medium">
          Customize tenant properties, user access levels, payment options, and system tokens.
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 items-start">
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
                    defaultValue="Vanya Kumari"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:focus:ring-indigo-500/20 text-sm font-medium"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">Email Address</label>
                  <input
                    type="email"
                    defaultValue="vanyakumari6303@gmail.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:focus:ring-indigo-500/20 text-sm font-medium"
                  />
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
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold text-zinc-900 dark:text-white">API Credentials & Keys</h3>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">Integrate credentials for checkout payment providers (FastAPI hooks)</p>
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                  <span className="ml-2 text-zinc-500">Loading integrations...</span>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {["razorpay", "shiprocket", "delhivery", "twilio", "google", "email"].map(provider => (
                    <div key={provider}>
                      {renderProviderCard(provider)}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Save Action Footer */}
          <div className="flex items-center justify-end pt-6 border-t border-zinc-150 dark:border-zinc-800">
            <button 
              onClick={handleSave}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-lg shadow-indigo-600/10 transition-colors"
            >
              <Save className="w-4 h-4" /> Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}