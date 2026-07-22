/**
 * Frontend-only product image store.
 * Since the backend Product model does not support image_url,
 * we persist custom per-product images in localStorage keyed by product ID.
 *
 * Storage key: "product_images"
 * Value: Record<productId, imageUrl>  (imageUrl may be a data-URL or remote URL)
 */

import { defaultStorageProvider } from "../core/storage/storage-provider";

const STORAGE_KEY = "product_images";

function readStore(): Record<string, string> {
  const data = defaultStorageProvider.get<Record<string, string>>(STORAGE_KEY);
  if (data) return data;

  // Fallback for raw legacy un-enveloped data
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && !("data" in parsed)) {
          // Auto-migrate to envelope format
          defaultStorageProvider.set(STORAGE_KEY, parsed);
          return parsed;
        }
      }
    } catch {}
  }
  return {};
}

function writeStore(store: Record<string, string>): void {
  defaultStorageProvider.set(STORAGE_KEY, store);
}

/** Save a custom image URL for a product ID */
export function saveProductImage(productId: string, imageUrl: string): void {
  const store = readStore();
  store[productId] = imageUrl;
  writeStore(store);
}

/** Retrieve the custom image URL for a product ID, or null if not set */
export function getProductImage(productId: string): string | null {
  const store = readStore();
  return store[productId] ?? null;
}

/** Remove a product's custom image (e.g. on product delete) */
export function removeProductImage(productId: string): void {
  const store = readStore();
  delete store[productId];
  writeStore(store);
}

/** Get the full store map */
export function getAllProductImages(): Record<string, string> {
  return readStore();
}
