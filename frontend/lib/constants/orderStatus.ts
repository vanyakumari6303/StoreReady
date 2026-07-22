/**
 * StoreReady Order Status Constants
 */

export const ORDER_STATUS_COLORS: Record<string, string> = {
  pending:         "#ECC94B", // Yellow
  pending_payment: "#F6AD55", // Orange
  processing:      "#8CC0EB", // Light Blue
  packed:          "#BFDDF0", // Sky Blue
  shipped:         "#9AB17A", // Sage Green
  delivered:       "#68A353", // Green
  completed:       "#48BB78", // Emerald Green
  cancelled:       "#FC8181", // Light Red
  refunded:        "#FEB2B2", // Soft Red
};

export const ORDER_STATUS_LABELS: Record<string, string> = {
  pending:         "Pending",
  pending_payment: "Pending Payment",
  processing:      "Processing",
  packed:          "Packed",
  shipped:         "Shipped",
  delivered:       "Delivered",
  completed:       "Completed",
  cancelled:       "Cancelled",
  refunded:        "Refunded",
};

export const ORDER_STATUS_SEQUENCE = [
  "pending",
  "processing",
  "packed",
  "shipped",
  "delivered",
];

export const TERMINAL_STATUSES = new Set(["cancelled", "refunded", "completed"]);
