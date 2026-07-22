import { api } from "./client";
import { Product } from "@/types/api";

export async function fetchProducts(): Promise<Product[]> {
  const res = await api.get<Product[]>("/products/");
  return res.data;
}

export async function getProductById(id: string): Promise<Product> {
  const res = await api.get<Product>(`/products/${id}`);
  return res.data;
}

export async function createProduct(data: {
  name: string;
  description?: string | null;
  price: number;
  stock_quantity: number;
  category?: string | null;
  image_url?: string | null;
  supplier_id?: string | null;
}): Promise<Product> {
  const res = await api.post<Product>("/products/", data);
  return res.data;
}

export async function updateProduct(
  id: string,
  data: {
    name?: string;
    description?: string | null;
    price?: number;
    stock_quantity?: number;
    category?: string | null;
    image_url?: string | null;
    supplier_id?: string | null;
    is_active?: boolean;
  }
): Promise<Product> {
  const res = await api.put<Product>(`/products/${id}`, data);
  return res.data;
}

export async function deleteProduct(id: string): Promise<void> {
  await api.delete(`/products/${id}`);
}
