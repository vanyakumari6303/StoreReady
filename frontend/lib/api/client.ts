import axios from "axios";
import { StorefrontAddressOut } from "@/types/api";
import {
  getStoredAdminToken,
  getStoredAdminTenantId,
  getStoredAdminRefreshToken,
  storeAdminSession,
  clearAdminSession,
  getStoredCustomerToken,
  getStoredCustomerTenantId,
  getStoredCustomerRefreshToken,
  storeCustomerSession,
  clearCustomerSession,
  AUTH_API_URL_KEY,
} from "@/lib/auth/auth";

// Read API URL from environment variables or default to standard backend port
// In the browser, use a relative path so all requests go through the Next.js
// proxy rewrite (/api/v1/* → http://localhost:8000/api/v1/*).
// This avoids CORS entirely since the browser sees requests as same-origin.
let API_URL = "/api/v1"; // default for browser (same-origin via Next.js proxy)
if (typeof window !== "undefined") {
  const savedUrl = localStorage.getItem(AUTH_API_URL_KEY);
  if (savedUrl) {
    if (savedUrl.includes("localhost:8000") || savedUrl.includes("127.0.0.1:8000")) {
      API_URL = "/api/v1";
    } else {
      API_URL = savedUrl;
    }
  }
  // else keep the relative path default
} else {
  // Server-side rendering: use absolute URL (no CORS on server-to-server)
  API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1";
}

// ─────────────────────────────────────────────────────────────
// Admin / Merchant Headers & Client Configuration
// ─────────────────────────────────────────────────────────────

export const getAdminHeaders = (): Record<string, string> => {
  if (typeof window === "undefined") return {};
  
  const tenantId = getStoredAdminTenantId() || process.env.NEXT_PUBLIC_TENANT_ID || "";
  const token = getStoredAdminToken() || process.env.NEXT_PUBLIC_TOKEN || "";
  
  const headers: Record<string, string> = {
    "X-Tenant-ID": tenantId,
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
};

export const adminApi = axios.create({
  baseURL: API_URL,
});

adminApi.interceptors.request.use((config) => {
  const headers = getAdminHeaders();
  for (const [key, value] of Object.entries(headers)) {
    if (value) {
      config.headers.set(key, value);
    }
  }
  return config;
});

let adminRefreshPromise: Promise<any> | null = null;

adminApi.interceptors.response.use(
  (response) => response,
  async (error) => {
    if ((error.response?.status === 401 || error.response?.status === 403) && typeof window !== "undefined") {
      const tenantId = getStoredAdminTenantId();
      const refreshToken = getStoredAdminRefreshToken();
      const originalRequest = error.config;

      if (error.response?.status === 403 || !refreshToken || !tenantId || !originalRequest || originalRequest.__isRetry) {
        clearAdminSession();
        if (window.location.pathname !== "/login" && window.location.pathname !== "/register") {
          window.location.href = "/login?expired=true";
        }
        return Promise.reject(error);
      }

      if (!adminRefreshPromise) {
        adminRefreshPromise = (async () => {
          try {
            const response = await axios.post<{ access_token: string; refresh_token?: string }>(
              `${API_URL}/auth/refresh`,
              { refresh_token: refreshToken },
              { headers: { 'X-Tenant-ID': tenantId } }
            );
            const newAccessToken = response.data.access_token;
            const newRefreshToken = response.data.refresh_token || refreshToken;
            storeAdminSession(newAccessToken, newRefreshToken, tenantId);
            originalRequest.headers = {
              ...(originalRequest.headers || {}),
              Authorization: `Bearer ${newAccessToken}`,
              'X-Tenant-ID': tenantId,
            };
            originalRequest.__isRetry = true;
            return adminApi.request(originalRequest);
          } catch (refreshError) {
            clearAdminSession();
            if (window.location.pathname !== "/login" && window.location.pathname !== "/register") {
              window.location.href = "/login?expired=true";
            }
            return Promise.reject(refreshError);
          } finally {
            adminRefreshPromise = null;
          }
        })();
      }

      return adminRefreshPromise;
    }
    return Promise.reject(error);
  }
);

// ─────────────────────────────────────────────────────────────
// Customer Storefront Headers & Client Configuration
// ─────────────────────────────────────────────────────────────

export const getCustomerHeaders = (): Record<string, string> => {
  if (typeof window === "undefined") return {};
  
  const tenantId = getStoredCustomerTenantId() || getStoredAdminTenantId() || process.env.NEXT_PUBLIC_TENANT_ID || "";
  const token = getStoredCustomerToken() || "";
  
  const headers: Record<string, string> = {
    "X-Tenant-ID": tenantId,
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
};

export const storefrontApi = axios.create({
  baseURL: API_URL,
});

storefrontApi.interceptors.request.use((config) => {
  const headers = getCustomerHeaders();
  for (const [key, value] of Object.entries(headers)) {
    if (value) {
      config.headers.set(key, value);
    }
  }
  return config;
});

let customerRefreshPromise: Promise<any> | null = null;

storefrontApi.interceptors.response.use(
  (response) => response,
  async (error) => {
    if ((error.response?.status === 401 || error.response?.status === 403) && typeof window !== "undefined") {
      const tenantId = getStoredCustomerTenantId() || getStoredAdminTenantId();
      const refreshToken = getStoredCustomerRefreshToken();
      const originalRequest = error.config;

      if (error.response?.status === 403 || !refreshToken || !tenantId || !originalRequest || originalRequest.__isRetry) {
        clearCustomerSession();
        // Redirect to customer login
        if (window.location.pathname !== "/store/login" && window.location.pathname !== "/store/register") {
          window.location.href = "/store/login?expired=true";
        }
        return Promise.reject(error);
      }

      if (!customerRefreshPromise) {
        customerRefreshPromise = (async () => {
          try {
            const response = await axios.post<{ access_token: string; refresh_token?: string }>(
              `${API_URL}/auth/refresh`,
              { refresh_token: refreshToken },
              { headers: { 'X-Tenant-ID': tenantId } }
            );
            const newAccessToken = response.data.access_token;
            const newRefreshToken = response.data.refresh_token || refreshToken;
            storeCustomerSession(newAccessToken, newRefreshToken, tenantId);
            originalRequest.headers = {
              ...(originalRequest.headers || {}),
              Authorization: `Bearer ${newAccessToken}`,
              'X-Tenant-ID': tenantId,
            };
            originalRequest.__isRetry = true;
            return storefrontApi.request(originalRequest);
          } catch (refreshError) {
            clearCustomerSession();
            if (window.location.pathname !== "/store/login" && window.location.pathname !== "/store/register") {
              window.location.href = "/store/login?expired=true";
            }
            return Promise.reject(refreshError);
          } finally {
            customerRefreshPromise = null;
          }
        })();
      }

      return customerRefreshPromise;
    }
    return Promise.reject(error);
  }
);

// ─────────────────────────────────────────────────────────────
// Default Exports for Backwards Compatibility
// ─────────────────────────────────────────────────────────────

export const api = adminApi;
export default adminApi;

// ─────────────────────────────────────────────────────────────
// Storefront Checkout Functions
// ─────────────────────────────────────────────────────────────

export const checkoutCart = async (data: any): Promise<any> => {
  const res = await storefrontApi.post("/storefront/checkout", data);
  return res.data;
};

export const checkoutCartGuest = async (data: any): Promise<any> => {
  const res = await storefrontApi.post("/storefront/checkout", data);
  return res.data;
};

export const getStorefrontAddresses = async (): Promise<StorefrontAddressOut[]> => {
  const res = await storefrontApi.get<StorefrontAddressOut[]>("/storefront/customer/addresses");
  return res.data;
};
