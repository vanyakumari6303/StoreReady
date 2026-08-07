"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { AuthContext } from "./auth-context";
import { UserResponse } from "@/types/api";
import { api } from "@/lib/api/client";
import {
  getStoredAdminToken,
  getStoredAdminTenantId,
  storeAdminSession,
  clearAdminSession,
  migrateAuthSessions,
} from "./auth";
import { GoogleAuthService } from "./google-auth-service";
import { migrateStorage } from "@/lib/promotions/storage";
import { defaultLogger } from "@/lib/core/logging/logger";

const logger = defaultLogger.child({ module: "AuthProvider" });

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
      logger.error("Failed to load user profile", { data: { error } });
      // Clear invalid credentials
      clearAdminSession();
      setUser(null);
      setTenantId(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial session restoration
  useEffect(() => {
    const restoreSession = async () => {
      // Run safe session migration from legacy storage keys
      migrateAuthSessions();
      // Run promotions storage migrations on boot
      migrateStorage();

      const token = getStoredAdminToken();
      const activeTenantId = getStoredAdminTenantId();

      if (token && activeTenantId) {
        await loadProfile(token, activeTenantId);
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
      const response = await api.post<{ access_token: string; refresh_token?: string }>("/auth/login", 
        { email, password },
        {
          headers: {
            "X-Tenant-ID": activeTenantId,
          },
        }
      );
      
      const token = response.data.access_token;
      const refreshToken = response.data.refresh_token || "";
      storeAdminSession(token, refreshToken, activeTenantId);
      
      // Load user profile details
      await loadProfile(token, activeTenantId);
    } catch (error) {
      setLoading(false);
      throw error;
    }
  };

  // Google Login handler
  const loginWithGoogle = async (credential: string) => {
    setLoading(true);
    try {
      const data = await GoogleAuthService.login(credential);
      
      const token = data.access_token;
      const refreshToken = data.refresh_token || "";
      const userTenantId = data.user.tenant_id;
      
      storeAdminSession(token, refreshToken, userTenantId);
      
      setUser(data.user);
      setTenantId(userTenantId);
      setLoading(false);
    } catch (error) {
      setLoading(false);
      throw error;
    }
  };

  // Phone Login handler
  const loginWithPhone = async (phone: string, otp: string, tenantId?: string) => {
    setLoading(true);
    try {
      const { verifyPhoneOtp } = await import("./sms-auth-service");
      const activeTenant = tenantId || getStoredAdminTenantId() || undefined;
      const res = await verifyPhoneOtp(phone, otp, activeTenant);

      const token = res.access_token;
      const refreshToken = res.refresh_token || "";
      const userTenantId = res.user.tenant_id;

      storeAdminSession(token, refreshToken, userTenantId);
      await loadProfile(token, userTenantId);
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
    clearAdminSession();
    setUser(null);
    setTenantId(null);
    if (typeof window !== "undefined" && window.location.pathname !== "/login") {
      router.push("/login");
    }
  }, [router]);

  // Session refresh handler
  const refresh = async () => {
    const token = getStoredAdminToken();
    const activeTenantId = getStoredAdminTenantId();
    if (token && activeTenantId) {
      await loadProfile(token, activeTenantId);
    }
  };

  // Redirect already-logged-in admins away from auth pages (login/register)
  // NOTE: We do NOT redirect unauthenticated users globally here —
  //       that is handled by ProtectedRoute inside the (dashboard) layout.
  //       Public storefront and home pages must remain accessible without auth.
  useEffect(() => {
    if (!loading && user) {
      const isAuthPage =
        pathname === "/login" ||
        pathname === "/register" ||
        pathname === "/register-business";
      if (isAuthPage) {
        if (user.role.toLowerCase() === "customer") {
          router.push("/customer-portal");
        } else {
          router.push("/dashboard");
        }
      }
    }
  }, [user, loading, pathname, router]);

  return (
    <AuthContext.Provider value={{ user, loading, tenantId, login, loginWithGoogle, loginWithPhone, register, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}
