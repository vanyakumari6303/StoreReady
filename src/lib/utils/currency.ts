/**
 * Formats a numeric amount into a currency string.
 * Supports dynamic configuration via localStorage for tenant-specific currencies.
 * Defaults to INR (₹) formatting with Indian locale ("en-IN").
 */
export function formatCurrency(amount: number, currencyCode?: string): string {
  let selectedCurrency = currencyCode;
  
  if (!selectedCurrency && typeof window !== "undefined") {
    selectedCurrency = localStorage.getItem("storeready_currency") || "INR";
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
    console.error("Failed to format currency, falling back to INR:", error);
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(amount);
  }
}
