import axios from "axios";

// Read API URL from environment variables or default to standard backend port
let API_URL = "http://localhost:8000/api/v1";
if (typeof window !== "undefined") {
  const savedUrl = localStorage.getItem("storeready_api_url");
  if (savedUrl) {
    // Normalize any old 127.0.0.1 references to localhost for CORS compatibility
    const normalized = savedUrl.replace("127.0.0.1", "localhost");
    localStorage.setItem("storeready_api_url", normalized);
    API_URL = normalized;
  }
} else if (process.env.NEXT_PUBLIC_API_URL) {
  API_URL = process.env.NEXT_PUBLIC_API_URL;
}

// Retrieve headers dynamically from localStorage or environment fallbacks
export const getApiHeaders = () => {
  if (typeof window === "undefined") return {};
  
  // Try to load configured credentials from local storage
  const tenantId = localStorage.getItem("storeready_tenant_id") || process.env.NEXT_PUBLIC_TENANT_ID || "";
  const token = localStorage.getItem("storeready_token") || process.env.NEXT_PUBLIC_TOKEN || "";
  
  return {
    "X-Tenant-ID": tenantId,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export const api = axios.create({
  baseURL: API_URL,
});

// Request interceptor to automatically add tenant context and auth tokens
api.interceptors.request.use((config) => {
  const headers = getApiHeaders();
  Object.assign(config.headers, headers);
  return config;
});

// Response interceptor to handle 401 Unauthorized globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("storeready_token");
        // Prevent redirect loop if already on login page
        if (window.location.pathname !== "/login" && window.location.pathname !== "/register") {
          window.location.href = "/login?expired=true";
        }
      }
    }
    return Promise.reject(error);
  }
);
