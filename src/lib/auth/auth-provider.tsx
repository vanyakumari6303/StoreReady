"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { AuthContext } from "./auth-context";
import { UserResponse } from "@/types/api";
import { api } from "@/lib/api/client";
import { AUTH_TOKEN_KEY, AUTH_TENANT_KEY } from "./auth";
import LoadingSpinner from "@/components/LoadingSpinner";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [tenantId, setTenantId] = useState<string | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  // Load profile on mount or token change
  const loadProfile = useCallback(async (token: string, activeTenantId: string) => {
    try {
      const response = await api.get<UserResponse>("/auth/me", {
        headers: {
          "Authorization": `Bearer ${token}`,
          "X-Tenant-ID": activeTenantId,
        },
      });
      setUser(response.data);
      setTenantId(activeTenantId);
    } catch (error) {
      console.error("Failed to load user profile:", error);
      // Clear invalid credentials
      localStorage.removeItem(AUTH_TOKEN_KEY);
      setUser(null);
      setTenantId(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial session restoration
  useEffect(() => {
    const restoreSession = async () => {
      if (typeof window !== "undefined") {
        const token = localStorage.getItem(AUTH_TOKEN_KEY);
        const activeTenantId = localStorage.getItem(AUTH_TENANT_KEY);
        if (token && activeTenantId) {
          await loadProfile(token, activeTenantId);
        } else {
          setLoading(false);
        }
      } else {
        setLoading(false);
      }
    };
    restoreSession();
  }, [loadProfile]);

  // Login handler
  const login = async (email: string, password: string, activeTenantId: string) => {
    setLoading(true);
    try {
      const response = await api.post<{ access_token: string }>("/auth/login", 
        { email, password },
        {
          headers: {
            "X-Tenant-ID": activeTenantId,
          },
        }
      );
      
      const token = response.data.access_token;
      localStorage.setItem(AUTH_TOKEN_KEY, token);
      localStorage.setItem(AUTH_TENANT_KEY, activeTenantId);
      
      // Load user profile details
      await loadProfile(token, activeTenantId);
    } catch (error) {
      setLoading(false);
      throw error;
    }
  };

  // Register handler
  const register = async (fullName: string, email: string, password: string, activeTenantId: string) => {
    setLoading(true);
    try {
      await api.post("/auth/register", 
        { full_name: fullName, email, password },
        {
          headers: {
            "X-Tenant-ID": activeTenantId,
          },
        }
      );
      // Auto login after registration
      await login(email, password, activeTenantId);
    } catch (error) {
      setLoading(false);
      throw error;
    }
  };

  // Logout handler
  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    setUser(null);
    setTenantId(null);
    router.push("/login");
  }, [router]);

  // Intercept 401 Unauthorized API responses globally to sign out
  useEffect(() => {
    const interceptor = api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          console.warn("Unauthorized API call detected - logging out");
          logout();
        }
        return Promise.reject(error);
      }
    );

    return () => {
      api.interceptors.response.eject(interceptor);
    };
  }, [logout]);

  // Handle redirects on mount if session is active/inactive
  useEffect(() => {
    if (!loading) {
      const isAuthPage = pathname === "/login" || pathname === "/register" || pathname === "/register-business";
      if (user && isAuthPage) {
        if (user.role.toLowerCase() === "customer") {
          router.push("/customer-portal");
        } else {
          router.push("/dashboard");
        }
      } else if (!user && !isAuthPage) {
        router.push("/login");
      }
    }
  }, [user, loading, pathname, router]);

  if (loading) {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center bg-zinc-50 dark:bg-zinc-950 z-50 space-y-4">
        <LoadingSpinner size="lg" />
        <p className="text-sm font-semibold text-zinc-550 dark:text-zinc-400">Verifying secure session...</p>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, loading, tenantId, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
