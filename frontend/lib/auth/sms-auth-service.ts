function getApiUrl(): string {
  if (typeof window !== "undefined") {
    return localStorage.getItem("STOREREADY_ADMIN_API_URL") || process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1";
  }
  return process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1";
}

export interface SendOtpResponse {
  success: boolean;
  message: string;
}

export interface VerifyOtpResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: {
    id: string;
    email: string;
    phone?: string;
    full_name?: string;
    role: string;
    tenant_id: string;
  };
}

export async function sendPhoneOtp(phone: string, tenantId?: string, isCustomer?: boolean): Promise<SendOtpResponse> {
  const baseUrl = getApiUrl();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (tenantId) {
    headers["X-Tenant-ID"] = tenantId;
  }

  // Auto-detect storefront context if parameter is omitted
  const customerMode = isCustomer !== undefined 
    ? isCustomer 
    : (typeof window !== "undefined" && window.location.pathname.includes("/store"));

  const path = customerMode ? "/storefront/auth/send-otp" : "/auth/send-otp";

  const response = await fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify({ phone }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || "Failed to send OTP verification code.");
  }

  return data;
}

export async function verifyPhoneOtp(phone: string, otp: string, tenantId?: string, isCustomer?: boolean): Promise<VerifyOtpResponse> {
  const baseUrl = getApiUrl();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (tenantId) {
    headers["X-Tenant-ID"] = tenantId;
  }

  // Auto-detect storefront context if parameter is omitted
  const customerMode = isCustomer !== undefined 
    ? isCustomer 
    : (typeof window !== "undefined" && window.location.pathname.includes("/store"));

  const path = customerMode ? "/storefront/auth/verify-otp" : "/auth/verify-otp";

  const response = await fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify({ phone, otp }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || "Invalid or expired verification code.");
  }

  return data;
}
