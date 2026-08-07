import { storefrontApi as api } from "./client";
import { 
  StorefrontInfo, 
  StorefrontProductOut, 
  StorefrontProductPage, 
  StorefrontToken, 
  StorefrontAddressOut, 
  StorefrontReviewOut, 
  StorefrontCartOut 
} from "@/types/api";

export async function fetchStorefrontInfo(): Promise<StorefrontInfo> {
  const res = await api.get<StorefrontInfo>("/storefront/info");
  return res.data;
}

export async function fetchStorefrontProducts(params: {
  search?: string;
  category?: string;
  brand?: string;
  min_price?: number;
  max_price?: number;
  in_stock?: boolean;
  sort_by?: string;
  page?: number;
  limit?: number;
}): Promise<StorefrontProductPage> {
  const res = await api.get<StorefrontProductPage>("/storefront/products", { params });
  return res.data;
}

export async function fetchStorefrontProductDetails(slugOrId: string): Promise<StorefrontProductOut> {
  const res = await api.get<StorefrontProductOut>(`/storefront/products/${slugOrId}`);
  return res.data;
}

export async function fetchStorefrontCategories(): Promise<string[]> {
  const res = await api.get<string[]>("/storefront/categories");
  return res.data;
}

// Authentication
export async function registerCustomer(data: any): Promise<StorefrontToken> {
  const res = await api.post<StorefrontToken>("/storefront/auth/register", data);
  return res.data;
}

export async function loginCustomer(data: any): Promise<StorefrontToken> {
  const res = await api.post<StorefrontToken>("/storefront/auth/login", data);
  return res.data;
}

export async function fetchCustomerProfile(): Promise<any> {
  const res = await api.get("/storefront/auth/me");
  return res.data;
}

export async function updateCustomerProfile(data: { full_name: string }): Promise<any> {
  const res = await api.put("/storefront/auth/me", data);
  return res.data;
}


// Reviews
export async function fetchProductReviews(productId: string): Promise<StorefrontReviewOut[]> {
  const res = await api.get<StorefrontReviewOut[]>(`/storefront/products/${productId}/reviews`);
  return res.data;
}

export async function submitProductReview(productId: string, data: { rating: number; review_text?: string }): Promise<StorefrontReviewOut> {
  const res = await api.post<StorefrontReviewOut>(`/storefront/products/${productId}/reviews`, data);
  return res.data;
}

// Address Book
export async function fetchAddresses(): Promise<StorefrontAddressOut[]> {
  const res = await api.get<StorefrontAddressOut[]>("/storefront/customer/addresses");
  return res.data;
}

export async function createAddress(data: any): Promise<StorefrontAddressOut> {
  const res = await api.post<StorefrontAddressOut>("/storefront/customer/addresses", data);
  return res.data;
}

export async function deleteAddress(addressId: string): Promise<any> {
  const res = await api.delete(`/storefront/customer/addresses/${addressId}`);
  return res.data;
}

// Wishlist
export async function fetchWishlist(): Promise<StorefrontProductOut[]> {
  const res = await api.get<StorefrontProductOut[]>("/storefront/wishlist");
  return res.data;
}

export async function addToWishlist(productId: string): Promise<any> {
  const res = await api.post("/storefront/wishlist", null, { params: { product_id: productId } });
  return res.data;
}

export async function removeFromWishlist(productId: string): Promise<any> {
  const res = await api.delete(`/storefront/wishlist/${productId}`);
  return res.data;
}

export async function syncWishlist(productIds: string[]): Promise<any> {
  const res = await api.post("/storefront/wishlist/sync", productIds);
  return res.data;
}

// Cart
export async function fetchCart(): Promise<StorefrontCartOut> {
  const res = await api.get<StorefrontCartOut>("/storefront/cart");
  return res.data;
}

export async function addToCart(productId: string, quantity: number): Promise<StorefrontCartOut> {
  const res = await api.post<StorefrontCartOut>("/storefront/cart/items", { product_id: productId, quantity });
  return res.data;
}

export async function updateCartItem(itemId: string, quantity: number): Promise<StorefrontCartOut> {
  const res = await api.patch<StorefrontCartOut>(`/storefront/cart/items/${itemId}`, { quantity });
  return res.data;
}

export async function removeFromCart(itemId: string): Promise<StorefrontCartOut> {
  const res = await api.delete<StorefrontCartOut>(`/storefront/cart/items/${itemId}`);
  return res.data;
}

export async function mergeCart(items: { product_id: string; quantity: number }[]): Promise<StorefrontCartOut> {
  const res = await api.post<StorefrontCartOut>("/storefront/cart/merge", items);
  return res.data;
}

// Checkout
export async function checkoutCart(data: any): Promise<any> {
  const res = await api.post("/storefront/checkout", data);
  return res.data;
}
