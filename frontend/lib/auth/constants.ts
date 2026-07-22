// Centralized Storage Keys Registry for Session Isolation

// Merchant/Admin Session Keys
export const ADMIN_TOKEN_KEY = "STOREREADY_ADMIN_TOKEN";
export const ADMIN_REFRESH_TOKEN_KEY = "STOREREADY_ADMIN_REFRESH_TOKEN";
export const ADMIN_TENANT_KEY = "STOREREADY_ADMIN_TENANT_ID";
export const ADMIN_USER_ID_KEY = "STOREREADY_ADMIN_USER_ID";

// Customer/Storefront Session Keys
export const CUSTOMER_TOKEN_KEY = "STOREREADY_CUSTOMER_TOKEN";
export const CUSTOMER_REFRESH_TOKEN_KEY = "STOREREADY_CUSTOMER_REFRESH_TOKEN";
export const CUSTOMER_TENANT_KEY = "STOREREADY_CUSTOMER_TENANT_ID";
export const CUSTOMER_ID_KEY = "STOREREADY_CUSTOMER_ID";

// Global / Config Keys
export const AUTH_API_URL_KEY = "storeready_api_url";
export const AUTH_CURRENCY_KEY = "storeready_currency";

// Legacy Compatibility Keys (Only for fallback/read-only on legacy pages)
export const LEGACY_AUTH_TENANT_KEY = "auth_tenant";
export const LEGACY_AUTH_TOKEN_KEY = "storeready_token";
export const LEGACY_AUTH_REFRESH_TOKEN_KEY = "storeready_refresh_token";
export const LEGACY_AUTH_TENANT_ID_KEY = "storeready_tenant_id";
export const LEGACY_AUTH_CUSTOMER_ID_KEY = "storeready_customer_id";
export const LEGACY_AUTH_USER_ROLE_KEY = "auth_user_role";
export const LEGACY_AUTH_TOKEN_ALT_KEY = "auth_token";
