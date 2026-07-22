"use client";

import React from "react";
import { LogOut, User, Store } from "lucide-react";
import { useAuth } from "@/lib/auth/auth-context";
import ProtectedRoute from "@/lib/auth/protected-route";

export default function CustomerPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();

  return (
    <ProtectedRoute>
      <div 
        className="min-h-screen text-zinc-900 dark:text-zinc-100 flex flex-col"
        style={{ backgroundColor: "var(--sr-background)" }}
      >
        {/* Customer Portal Top Nav */}
        <header 
          className="sticky top-0 z-10 flex items-center justify-between h-16 px-6 border-b backdrop-blur-md bg-opacity-80 dark:bg-opacity-80"
          style={{
            backgroundColor: "var(--sr-surface)",
            borderColor: "var(--sr-border)"
          }}
        >
          <div className="flex items-center gap-3">
            <div 
              className="p-2 rounded-xl flex-shrink-0 shadow-sm"
              style={{
                backgroundColor: "var(--sr-primary)",
                color: "#2D3748"
              }}
            >
              <Store className="w-5 h-5" />
            </div>
            <span 
              className="font-extrabold text-lg tracking-tight"
              style={{ color: "var(--sr-text-primary)" }}
            >
              StoreReady Customer Portal
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3 pl-3">
              <div className="flex flex-col text-right">
                <span 
                  className="text-sm font-semibold leading-none"
                  style={{ color: "var(--sr-text-primary)" }}
                >
                  {user?.full_name || user?.email}
                </span>
                <span 
                  className="text-[10px] font-bold uppercase mt-0.5 tracking-wider"
                  style={{ color: "var(--sr-text-secondary)" }}
                >
                  Customer Account
                </span>
              </div>
              <div 
                className="p-2 rounded-xl border relative"
                style={{
                  backgroundColor: "var(--sr-secondary)",
                  color: "#2D3748",
                  borderColor: "var(--sr-border)"
                }}
              >
                <User className="w-4 h-4" />
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white dark:border-zinc-900"></span>
              </div>
              {/* Logout button */}
              <button
                onClick={logout}
                className="p-2 rounded-xl text-zinc-500 hover:text-rose-600 dark:text-zinc-400 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-all duration-200"
                title="Sign Out"
                aria-label="Sign Out"
              >
                <LogOut className="w-4.5 h-4.5" />
              </button>
            </div>
          </div>
        </header>

        {/* Content pane */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto">
          <div className="max-w-7xl mx-auto space-y-6 animate-fade-in">
            {children}
          </div>
        </main>
      </div>
    </ProtectedRoute>
  );
}
