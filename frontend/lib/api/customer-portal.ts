import { storefrontApi as api } from "./client";
import { CustomerProfile, CustomerDashboardSummary, SalesOrder } from "@/types/api";

export async function fetchCustomerProfile(): Promise<CustomerProfile> {
  const res = await api.get<CustomerProfile>("/customer-portal/profile");
  return res.data;
}

export async function fetchCustomerDashboard(): Promise<CustomerDashboardSummary> {
  const res = await api.get<CustomerDashboardSummary>("/customer-portal/dashboard");
  return res.data;
}

export async function fetchCustomerOrders(): Promise<SalesOrder[]> {
  const res = await api.get<SalesOrder[]>("/customer-portal/orders");
  return res.data;
}

export async function fetchCustomerOrderDetails(orderId: string): Promise<SalesOrder> {
  const res = await api.get<SalesOrder>(`/customer-portal/orders/${orderId}`);
  return res.data;
}
