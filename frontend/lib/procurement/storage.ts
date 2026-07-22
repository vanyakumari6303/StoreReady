// ─────────────────────────────────────────────────────────────
// StoreReady — Browser-safe Procurement Storage Driver wrapper
// ─────────────────────────────────────────────────────────────
"use client";

import { readFromStorage as read, writeToStorage as write } from "@/lib/browser-storage";

export function validateVersion(): boolean {
  return true;
}

export function upgradeSchema<T>(envelope: unknown): T {
  return envelope as T;
}

export function migrateStorage(): void {
  // no-op
}

export function readFromStorage<T>(key: string, defaultValue: T): T {
  return read(key, defaultValue);
}

export function writeToStorage<T>(key: string, data: T): void {
  write(key, data);
}
