import { api } from "./client";
import { Supplier } from "@/types/api";

export async function fetchSuppliers(): Promise<Supplier[]> {
  const res = await api.get<Supplier[]>("/suppliers/");
  return res.data;
}

export async function getSupplierById(id: string): Promise<Supplier> {
  const res = await api.get<Supplier>(`/suppliers/${id}`);
  return res.data;
}

export async function createSupplier(data: {
  name: string;
  category?: string | null;
  contact_email?: string | null;
  phone?: string | null;
}): Promise<Supplier> {
  const res = await api.post<Supplier>("/suppliers/", data);
  return res.data;
}

export async function updateSupplier(
  id: string,
  data: {
    name?: string;
    category?: string | null;
    contact_email?: string | null;
    phone?: string | null;
    is_verified?: boolean;
  }
): Promise<Supplier> {
  const res = await api.put<Supplier>(`/suppliers/${id}`, data);
  return res.data;
}

export async function deleteSupplier(id: string): Promise<void> {
  await api.delete(`/suppliers/${id}`);
}
