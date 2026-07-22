// ─────────────────────────────────────────────────────────────
// StoreReady Currency Formatting Utility (Adopted)
// ─────────────────────────────────────────────────────────────

import { AUTH_CURRENCY_KEY } from "@/lib/auth/auth";
import { defaultStorageProvider } from "../core/storage/storage-provider";

/**
 * Formats a numeric amount into a currency string.
 * Supports dynamic configuration via Storage Provider for tenant-specific currencies.
 * Defaults to INR (₹) formatting with Indian locale ("en-IN").
 */
export function formatCurrency(amount: number, currencyCode?: string): string {
  let selectedCurrency = currencyCode;
  
  if (!selectedCurrency) {
    selectedCurrency = defaultStorageProvider.get<string>(AUTH_CURRENCY_KEY) || undefined;
    
    // Fallback for raw legacy un-enveloped string
    if (!selectedCurrency && typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(AUTH_CURRENCY_KEY);
        if (raw) {
          selectedCurrency = raw;
          // Auto-migrate to envelope format
          defaultStorageProvider.set(AUTH_CURRENCY_KEY, raw);
        }
      } catch {}
    }
  }
  
  if (!selectedCurrency) {
    selectedCurrency = "INR";
  }

  // Map currency codes to corresponding locales
  let locale = "en-IN"; // Default for INR
  if (selectedCurrency === "USD") {
    locale = "en-US";
  } else if (selectedCurrency === "EUR") {
    locale = "de-DE";
  } else if (selectedCurrency === "GBP") {
    locale = "en-GB";
  }

  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: selectedCurrency,
    }).format(amount);
  } catch (error) {
    // Falls back to safe logger or direct console formatting warning if not initialized
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(amount);
  }
}
