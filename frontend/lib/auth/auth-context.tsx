"use client";

import { createContext, useContext } from "react";
import { UserResponse } from "@/types/api";

export interface AuthContextType {
  user: UserResponse | null;
  loading: boolean;
  tenantId: string | null;
  login: (email: string, password: string, tenantId: string) => Promise<void>;
  loginWithGoogle: (credential: string) => Promise<void>;
  loginWithPhone: (phone: string, otp: string, tenantId?: string) => Promise<void>;
  register: (fullName: string, email: string, password: string, tenantId: string) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
