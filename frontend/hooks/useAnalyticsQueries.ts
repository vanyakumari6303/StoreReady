import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import {
  DashboardOut,
  RevenueSummary,
  InventoryValuation,
  LowStockProduct,
  TopSellingProduct,
} from "@/types/api";

import { getStoredTenantId } from "@/lib/auth/auth";

const getTenantId = () => {
  if (typeof window === "undefined") return "ssr";
  return getStoredTenantId() || "default";
};

export const analyticsKeys = {
  all: ["analytics"] as const,
  dashboard: (tenantId: string) => [...analyticsKeys.all, "dashboard", tenantId] as const,
  revenue: (tenantId: string) => [...analyticsKeys.all, "revenue", tenantId] as const,
  inventory: (tenantId: string) => [...analyticsKeys.all, "inventory", tenantId] as const,
  lowStock: (tenantId: string) => [...analyticsKeys.all, "lowStock", tenantId] as const,
  topSelling: (tenantId: string) => [...analyticsKeys.all, "topSelling", tenantId] as const,
};

export function useDashboard() {
  const tenantId = getTenantId();
  return useQuery<DashboardOut>({
    queryKey: analyticsKeys.dashboard(tenantId),
    queryFn: async () => {
      const res = await api.get<DashboardOut>("/dashboard/");
      return res.data;
    },
    staleTime: 30000,
  });
}

export function useRevenueSummary() {
  const tenantId = getTenantId();
  return useQuery<RevenueSummary>({
    queryKey: analyticsKeys.revenue(tenantId),
    queryFn: async () => {
      const res = await api.get<RevenueSummary>("/analytics/revenue-summary");
      return res.data;
    },
    staleTime: 60000,
  });
}

export function useInventoryValuation() {
  const tenantId = getTenantId();
  return useQuery<InventoryValuation>({
    queryKey: analyticsKeys.inventory(tenantId),
    queryFn: async () => {
      const res = await api.get<InventoryValuation>("/analytics/inventory-valuation");
      return res.data;
    },
    staleTime: 60000,
  });
}

export function useLowStock() {
  const tenantId = getTenantId();
  return useQuery<LowStockProduct[]>({
    queryKey: analyticsKeys.lowStock(tenantId),
    queryFn: async () => {
      const res = await api.get<LowStockProduct[]>("/analytics/low-stock");
      return res.data;
    },
    staleTime: 30000,
  });
}

export function useTopSelling() {
  const tenantId = getTenantId();
  return useQuery<TopSellingProduct[]>({
    queryKey: analyticsKeys.topSelling(tenantId),
    queryFn: async () => {
      const res = await api.get<TopSellingProduct[]>("/analytics/top-selling");
      return res.data;
    },
    staleTime: 60000,
  });
}
