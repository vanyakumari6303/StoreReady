import { api } from "./client";
import { SalesOrder } from "@/types/api";

export async function fetchSalesOrders(): Promise<SalesOrder[]> {
  const res = await api.get<SalesOrder[]>("/sales-orders");
  return res.data;
}
