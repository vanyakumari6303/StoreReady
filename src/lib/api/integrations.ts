import { api } from "./client";

export interface IntegrationCredentials {
  [key: string]: string;
}

export interface IntegrationOut {
  provider: string;
  is_active: boolean;
  credentials_configured: boolean;
  webhook_configured: boolean;
  masked_credentials: Record<string, string>;
}

export interface IntegrationUpdate {
  credentials: IntegrationCredentials;
  webhook_secret?: string;
  is_active: boolean;
}

export interface TestConnectionResponse {
  status: string;
  message: string;
}

export async function fetchIntegrations(): Promise<IntegrationOut[]> {
  const res = await api.get<IntegrationOut[]>("/integrations");
  return res.data;
}

export async function updateIntegration(
  provider: string,
  payload: IntegrationUpdate
): Promise<{ status: string; message: string }> {
  const res = await api.put<{ status: string; message: string }>(`/integrations/${provider}`, payload);
  return res.data;
}

export async function testIntegrationConnection(
  provider: string,
  payload: IntegrationUpdate
): Promise<TestConnectionResponse> {
  const res = await api.post<TestConnectionResponse>(`/integrations/${provider}/test-connection`, payload);
  return res.data;
}

export const INTEGRATION_FIELDS: Record<string, { label: string; type: "text" | "password" | "email"; placeholder: string }[]> = {
  razorpay: [
    { label: "Key ID", type: "text", placeholder: "rzp_test_..." },
    { label: "Key Secret", type: "password", placeholder: "••••••••••••••••••••" },
    { label: "Webhook Secret", type: "password", placeholder: "••••••••••••••••" },
  ],
  shiprocket: [
    { label: "Email", type: "email", placeholder: "user@example.com" },
    { label: "Password", type: "password", placeholder: "••••••••••••••••" },
    { label: "Webhook Secret", type: "password", placeholder: "••••••••••••••••" },
  ],
  delhivery: [
    { label: "API Token", type: "password", placeholder: "••••••••••••••••••••" },
    { label: "Webhook Secret", type: "password", placeholder: "••••••••••••••••" },
  ],
  twilio: [
    { label: "Account SID", type: "text", placeholder: "ACxxxxxxxxxxxxxxxxxxxx" },
    { label: "Auth Token", type: "password", placeholder: "••••••••••••••••" },
    { label: "From Number", type: "text", placeholder: "+1234567890" },
    { label: "Webhook Secret", type: "password", placeholder: "••••••••••••••••" },
  ],
  google: [
    { label: "Client ID", type: "text", placeholder: "xxxxxxxxxx-xxxxxxxxxxxx.apps.googleusercontent.com" },
    { label: "Client Secret", type: "password", placeholder: "••••••••••••••••••••" },
    { label: "Webhook Secret", type: "password", placeholder: "••••••••••••••••" },
  ],
  email: [
    { label: "Type", type: "text", placeholder: "sendgrid | smtp | mock" },
    { label: "API Key / Username", type: "password", placeholder: "••••••••••••••••" },
    { label: "Sender Email", type: "email", placeholder: "sender@example.com" },
    { label: "SMTP Host", type: "text", placeholder: "smtp.example.com" },
    { label: "SMTP Port", type: "text", placeholder: "587" },
    { label: "SMTP Password", type: "password", placeholder: "••••••••••••••••" },
    { label: "Use TLS", type: "text", placeholder: "true | false" },
    { label: "Webhook Secret", type: "password", placeholder: "••••••••••••••••" },
  ],
};

export const PROVIDER_LABELS: Record<string, string> = {
  razorpay: "Razorpay Payments",
  shiprocket: "Shiprocket Shipping",
  delhivery: "Delhivery Shipping",
  twilio: "Twilio SMS/Voice",
  google: "Google OAuth",
  email: "Email Provider",
};