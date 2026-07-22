import { PromotionErrorCode } from "./types";

export interface ErrorCatalogEntry {
  code: PromotionErrorCode;
  message: string;
  severity: "info" | "warning" | "error";
  recoverable: boolean;
  recommendedAction: string;
}

export const ERROR_CATALOG: Record<PromotionErrorCode, ErrorCatalogEntry> = {
  PROMO_EXPIRED: {
    code: PromotionErrorCode.PROMO_EXPIRED,
    message: "This promotion campaign has expired.",
    severity: "warning",
    recoverable: true,
    recommendedAction: "Select another valid promotion code or preset.",
  },
  PROMO_PAUSED: {
    code: PromotionErrorCode.PROMO_PAUSED,
    message: "This promotion is temporarily paused by administrator.",
    severity: "warning",
    recoverable: true,
    recommendedAction: "Try again later or select another promotion.",
  },
  MIN_SUBTOTAL: {
    code: PromotionErrorCode.MIN_SUBTOTAL,
    message: "Minimum cart subtotal purchase limit is not met.",
    severity: "info",
    recoverable: true,
    recommendedAction: "Add more items to your cart to reach the threshold.",
  },
  CATEGORY_MISMATCH: {
    code: PromotionErrorCode.CATEGORY_MISMATCH,
    message: "No items in the shopping cart match the categories scope requirements.",
    severity: "info",
    recoverable: true,
    recommendedAction: "Add eligible category items to the cart.",
  },
  TIER_MISMATCH: {
    code: PromotionErrorCode.TIER_MISMATCH,
    message: "Customer profile segment or tier is not eligible.",
    severity: "info",
    recoverable: true,
    recommendedAction: "This promotion is reserved for other loyalty tier memberships.",
  },
  OUTSIDE_SCHEDULE: {
    code: PromotionErrorCode.OUTSIDE_SCHEDULE,
    message: "Outside active dates or happy hours scheduling parameters.",
    severity: "warning",
    recoverable: true,
    recommendedAction: "Check calendar details for valid active dates.",
  },
  LIMIT_REACHED: {
    code: PromotionErrorCode.LIMIT_REACHED,
    message: "Promotion redemption limit has been fully exhausted.",
    severity: "warning",
    recoverable: true,
    recommendedAction: "Select another promotional offer.",
  },
  STACKING_CONFLICT: {
    code: PromotionErrorCode.STACKING_CONFLICT,
    message: "Promotion conflicts with an already applied discount coupon.",
    severity: "info",
    recoverable: true,
    recommendedAction: "Remove previous coupon to apply this discount offer.",
  },
  INVALID_COUPON: {
    code: PromotionErrorCode.INVALID_COUPON,
    message: "Coupon token does not match active records.",
    severity: "error",
    recoverable: true,
    recommendedAction: "Double-check character spelling and code capitalization.",
  },
  UNKNOWN: {
    code: PromotionErrorCode.UNKNOWN,
    message: "An unknown validation error occurred.",
    severity: "error",
    recoverable: true,
    recommendedAction: "Contact support if problem persists.",
  },
};

export function lookupError(code: PromotionErrorCode): ErrorCatalogEntry {
  return ERROR_CATALOG[code] || ERROR_CATALOG[PromotionErrorCode.UNKNOWN];
}
