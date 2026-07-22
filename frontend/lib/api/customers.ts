import { api } from "./client";
import { Customer } from "@/types/api";

export async function fetchCustomers(): Promise<Customer[]> {
  const res = await api.get<Customer[]>("/customers/");
  return res.data;
}

export async function getCustomerById(id: string): Promise<Customer> {
  const res = await api.get<Customer>(`/customers/${id}`);
  return res.data;
}

export async function createCustomer(data: {
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
}): Promise<Customer> {
  const res = await api.post<Customer>("/customers/", data);
  return res.data;
}

export async function updateCustomer(
  id: string,
  data: {
    name?: string;
    email?: string | null;
    phone?: string | null;
    address?: string | null;
  }
): Promise<Customer> {
  const res = await api.put<Customer>(`/customers/${id}`, data);
  return res.data;
}

export async function deleteCustomer(id: string): Promise<void> {
  await api.delete(`/customers/${id}`);
}
