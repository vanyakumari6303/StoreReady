"use client";

import React, { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "./auth-context";
import LoadingSpinner from "@/components/LoadingSpinner";

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.push("/login");
      } else {
        const role = user.role.toLowerCase();
        const isCustomer = role === "customer";
        const isCustomerRoute = pathname?.startsWith("/customer-portal");

        // Customer users should be routed to customer portal
        if (isCustomer && !isCustomerRoute) {
          router.push("/customer-portal");
        } 
        // Admin/Staff users should not access customer portal pages directly
        else if (!isCustomer && isCustomerRoute) {
          router.push("/dashboard");
        }
      }
    }
  }, [user, loading, pathname, router]);

  if (loading) {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center bg-zinc-50 dark:bg-zinc-950 z-50 space-y-4">
        <LoadingSpinner size="lg" />
        <p className="text-sm font-semibold text-zinc-550 dark:text-zinc-400">Verifying permissions...</p>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  // Double check roles permissions match the current page to prevent flash content
  const userRole = user.role.toLowerCase();
  const isCustomer = userRole === "customer";
  const isCustomerRoute = pathname?.startsWith("/customer-portal");

  if (isCustomer && !isCustomerRoute) {
    return null;
  }
  if (!isCustomer && isCustomerRoute) {
    return null;
  }

  return <>{children}</>;
}
