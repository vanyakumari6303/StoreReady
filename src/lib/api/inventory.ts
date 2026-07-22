import { api } from "./client";
import { Product } from "@/types/api";

export async function fetchProducts(): Promise<Product[]> {
  const res = await api.get<Product[]>("/products");
  return res.data;
}
