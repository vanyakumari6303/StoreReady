// ─────────────────────────────────────────────────────────────
// StoreReady Isolated Authentication Helpers
// ─────────────────────────────────────────────────────────────

import { defaultStorageProvider } from "../core/storage/storage-provider";
import {
  ADMIN_TOKEN_KEY,
  ADMIN_REFRESH_TOKEN_KEY,
  ADMIN_TENANT_KEY,
  ADMIN_USER_ID_KEY,
  CUSTOMER_TOKEN_KEY,
  CUSTOMER_REFRESH_TOKEN_KEY,
  CUSTOMER_TENANT_KEY,
  CUSTOMER_ID_KEY,
  AUTH_API_URL_KEY,
  AUTH_CURRENCY_KEY,
  LEGACY_AUTH_TENANT_KEY,
  LEGACY_AUTH_TOKEN_KEY,
  LEGACY_AUTH_REFRESH_TOKEN_KEY,
  LEGACY_AUTH_TENANT_ID_KEY,
  LEGACY_AUTH_CUSTOMER_ID_KEY,
} from "./constants";

export { AUTH_API_URL_KEY, AUTH_CURRENCY_KEY };

// Helper to safely parse JWT payload on client side without verification
function parseJwtPayload(token: string): any {
  if (!token) return null;
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      window.atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
}

// ─────────────────────────────────────────────────────────────
// Merchant / Admin Session Helpers
// ─────────────────────────────────────────────────────────────

export function getStoredAdminToken(): string | null {
  return defaultStorageProvider.get<string>(ADMIN_TOKEN_KEY);
}

export function getStoredAdminTenantId(): string | null {
  return defaultStorageProvider.get<string>(ADMIN_TENANT_KEY);
}

export function getStoredAdminRefreshToken(): string | null {
  return defaultStorageProvider.get<string>(ADMIN_REFRESH_TOKEN_KEY);
}

export function storeAdminSession(
  accessToken: string,
  refreshToken: string,
  tenantId: string,
  userId?: string
): void {
  defaultStorageProvider.set(ADMIN_TOKEN_KEY, accessToken);
  defaultStorageProvider.set(ADMIN_REFRESH_TOKEN_KEY, refreshToken);
  defaultStorageProvider.set(ADMIN_TENANT_KEY, tenantId);
  if (userId) {
    defaultStorageProvider.set(ADMIN_USER_ID_KEY, userId);
  }
  // Write to legacy key for compatibility with existing dashboard page files
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(LEGACY_AUTH_TENANT_KEY, tenantId);
    } catch {}
  }
}

export function clearAdminSession(): void {
  defaultStorageProvider.remove(ADMIN_TOKEN_KEY);
  defaultStorageProvider.remove(ADMIN_REFRESH_TOKEN_KEY);
  defaultStorageProvider.remove(ADMIN_TENANT_KEY);
  defaultStorageProvider.remove(ADMIN_USER_ID_KEY);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(LEGACY_AUTH_TENANT_KEY);
    } catch {}
  }
}

// ─────────────────────────────────────────────────────────────
// Customer / Storefront Session Helpers
// ─────────────────────────────────────────────────────────────

export function getStoredCustomerToken(): string | null {
  return defaultStorageProvider.get<string>(CUSTOMER_TOKEN_KEY);
}

export function getStoredCustomerTenantId(): string | null {
  return defaultStorageProvider.get<string>(CUSTOMER_TENANT_KEY);
}

export function getStoredCustomerRefreshToken(): string | null {
  return defaultStorageProvider.get<string>(CUSTOMER_REFRESH_TOKEN_KEY);
}

export function storeCustomerSession(
  accessToken: string,
  refreshToken: string,
  tenantId: string,
  customerId?: string
): void {
  defaultStorageProvider.set(CUSTOMER_TOKEN_KEY, accessToken);
  defaultStorageProvider.set(CUSTOMER_REFRESH_TOKEN_KEY, refreshToken);
  defaultStorageProvider.set(CUSTOMER_TENANT_KEY, tenantId);
  if (customerId) {
    defaultStorageProvider.set(CUSTOMER_ID_KEY, customerId);
  }
}

export function clearCustomerSession(): void {
  defaultStorageProvider.remove(CUSTOMER_TOKEN_KEY);
  defaultStorageProvider.remove(CUSTOMER_REFRESH_TOKEN_KEY);
  defaultStorageProvider.remove(CUSTOMER_TENANT_KEY);
  defaultStorageProvider.remove(CUSTOMER_ID_KEY);
}

// ─────────────────────────────────────────────────────────────
// Legacy Session Migration Helper
// ─────────────────────────────────────────────────────────────

export function migrateAuthSessions(): void {
  if (typeof window === "undefined") return;

  const MIGRATION_FLAG = "storeready_session_migration_completed_v1";
  
  // Guard to ensure migration only runs once
  if (localStorage.getItem(MIGRATION_FLAG) === "true") {
    return;
  }

  // If we already have a valid session in the new keys, skip migration
  if (localStorage.getItem(ADMIN_TOKEN_KEY) || localStorage.getItem(CUSTOMER_TOKEN_KEY)) {
    try {
      localStorage.setItem(MIGRATION_FLAG, "true");
    } catch {}
    return;
  }

  try {
    const rawToken = localStorage.getItem(LEGACY_AUTH_TOKEN_KEY);
    const rawRefreshToken = localStorage.getItem(LEGACY_AUTH_REFRESH_TOKEN_KEY);
    const rawTenantId = localStorage.getItem(LEGACY_AUTH_TENANT_ID_KEY);
    const rawCustomerId = localStorage.getItem(LEGACY_AUTH_CUSTOMER_ID_KEY);

    if (rawToken) {
      const payload = parseJwtPayload(rawToken);
      const scope = payload?.scope;

      if (scope === "customer" || rawCustomerId) {
        // Migrate to Customer storage
        localStorage.setItem(CUSTOMER_TOKEN_KEY, JSON.stringify({ v: 1, ts: new Date().toISOString(), data: rawToken }));
        if (rawRefreshToken) {
          localStorage.setItem(CUSTOMER_REFRESH_TOKEN_KEY, JSON.stringify({ v: 1, ts: new Date().toISOString(), data: rawRefreshToken }));
        }
        if (rawTenantId) {
          localStorage.setItem(CUSTOMER_TENANT_KEY, JSON.stringify({ v: 1, ts: new Date().toISOString(), data: rawTenantId }));
        }
        if (rawCustomerId) {
          localStorage.setItem(CUSTOMER_ID_KEY, JSON.stringify({ v: 1, ts: new Date().toISOString(), data: rawCustomerId }));
        }
      } else {
        // Migrate to Admin storage
        localStorage.setItem(ADMIN_TOKEN_KEY, JSON.stringify({ v: 1, ts: new Date().toISOString(), data: rawToken }));
        if (rawRefreshToken) {
          localStorage.setItem(ADMIN_REFRESH_TOKEN_KEY, JSON.stringify({ v: 1, ts: new Date().toISOString(), data: rawRefreshToken }));
        }
        if (rawTenantId) {
          localStorage.setItem(ADMIN_TENANT_KEY, JSON.stringify({ v: 1, ts: new Date().toISOString(), data: rawTenantId }));
          // Legacy compatibility
          localStorage.setItem(LEGACY_AUTH_TENANT_KEY, rawTenantId);
        }
      }
    }

    // Clean up old legacy keys to prevent conflicts
    localStorage.removeItem(LEGACY_AUTH_TOKEN_KEY);
    localStorage.removeItem(LEGACY_AUTH_REFRESH_TOKEN_KEY);
    localStorage.removeItem(LEGACY_AUTH_TENANT_ID_KEY);
    localStorage.removeItem(LEGACY_AUTH_CUSTOMER_ID_KEY);
  } catch (err) {
    console.error("Graceful session migration warning:", err);
  } finally {
    // Flag migration as completed
    try {
      localStorage.setItem(MIGRATION_FLAG, "true");
    } catch {}
  }
}

// ─────────────────────────────────────────────────────────────
// Backward Compatibility / Legacy Helpers Aliases (Adopted for old files)
// ─────────────────────────────────────────────────────────────

export const AUTH_TOKEN_KEY = LEGACY_AUTH_TOKEN_KEY;
export const AUTH_TENANT_KEY = LEGACY_AUTH_TENANT_ID_KEY;
export const AUTH_REFRESH_TOKEN_KEY = LEGACY_AUTH_REFRESH_TOKEN_KEY;

export function getStoredToken(): string | null {
  return getStoredAdminToken();
}

export function getStoredTenantId(): string | null {
  return getStoredAdminTenantId();
}

export function getStoredRefreshToken(): string | null {
  return getStoredAdminRefreshToken();
}

export function storeAuthSession(accessToken: string, refreshToken: string, tenantId: string): void {
  storeAdminSession(accessToken, refreshToken, tenantId);
}

export function clearAuthSession(): void {
  clearAdminSession();
}
