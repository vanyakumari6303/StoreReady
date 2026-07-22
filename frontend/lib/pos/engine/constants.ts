// ─────────────────────────────────────────────────────────────
// POS Engine Constants
// Key bindings, shortcuts, and default labels
// ─────────────────────────────────────────────────────────────

export const KEYBOARD_SHORTCUTS = {
  SEARCH: "F2",
  CUSTOMER: "F4",
  PAYMENT: "F6",
  CHECKOUT: "F9",
  CANCEL: "Escape",
  PRINT: "Ctrl+P",
};

export const HOTKEY_LABELS = [
  { key: "F2", label: "Product Search" },
  { key: "F4", label: "Select Customer" },
  { key: "F6", label: "Open Payments" },
  { key: "F9", label: "Quick Checkout" },
  { key: "ESC", label: "Cancel Checkout" },
];

export const PAYMENT_METHODS = [
  { code: "cash", label: "Cash" },
  { code: "card", label: "Credit/Debit Card" },
  { code: "upi", label: "UPI Scan & Pay" },
  { code: "wallet", label: "Customer Wallet" },
] as const;
