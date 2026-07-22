export const AUTH_TOKEN_KEY = "storeready_token";
export const AUTH_TENANT_KEY = "storeready_tenant_id";
export const AUTH_API_URL_KEY = "storeready_api_url";
export const AUTH_CURRENCY_KEY = "storeready_currency";
export const AUTH_REFRESH_TOKEN_KEY = "storeready_refresh_token";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

export function getStoredTenantId(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(AUTH_TENANT_KEY);
}

export function clearAuthSession(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(AUTH_TOKEN_KEY);
  // Keep tenant ID and API URL so the user doesn't have to retype them
}

export function storeAuthSession(token: string, refreshToken: string, tenantId: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(AUTH_TOKEN_KEY, token);
  localStorage.setItem(AUTH_TENANT_KEY, tenantId);
  if (refreshToken) {
    localStorage.setItem("storeready_refresh_token", refreshToken);
  }
}
