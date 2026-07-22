import { api } from "./client";
import { Customer } from "@/types/api";

export async function fetchCustomers(): Promise<Customer[]> {
  const res = await api.get<Customer[]>("/customers");
  return res.data;
}
