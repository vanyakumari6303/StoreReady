/**
 * StoreReady Promotions Helpers
 */

export function generateRandomCode(prefix: string, length: number): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let randomPart = "";
  for (let i = 0; i < length; i++) {
    randomPart += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  const cleanPrefix = prefix ? prefix.trim().toUpperCase().replace(/[^A-Z0-9]/g, "") : "";
  return cleanPrefix ? `${cleanPrefix}-${randomPart}` : randomPart;
}

export function formatVersion(version: number): string {
  return `v${version}.0.0`;
}

export function generateId(type: "promo" | "coupon" | "campaign"): string {
  const uuid = Math.random().toString(36).substring(2, 11).toUpperCase();
  return `${type}_${uuid}`;
}

export function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}
