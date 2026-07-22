"use client";

import React, { useState } from "react";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import ProtectedRoute from "@/lib/auth/protected-route";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <ProtectedRoute>
      <div className="min-h-screen text-zinc-900 dark:text-zinc-100" style={{ backgroundColor: "var(--sr-background)" }}>
        {/* Sidebar Navigation */}
        <Sidebar
          isCollapsed={isCollapsed}
          setIsCollapsed={setIsCollapsed}
          mobileOpen={mobileOpen}
          setMobileOpen={setMobileOpen}
        />

        {/* Main Content Pane */}
        <div
          className={`flex flex-col min-h-screen transition-all duration-300 ${
            isCollapsed ? "md:pl-18" : "md:pl-64"
          }`}
        >
          {/* Top Header */}
          <Header setMobileOpen={setMobileOpen} />

          {/* Child Pages Container */}
          <main className="flex-1 p-6 md:p-8 overflow-y-auto">
            <div className="max-w-7xl mx-auto space-y-6 animate-fade-in">
              {children}
            </div>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
