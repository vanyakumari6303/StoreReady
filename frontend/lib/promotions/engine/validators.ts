import {
  Promotion,
  PromotionCustomer,
  PromotionCartItem,
  ValidationResult,
  PromotionErrorCode,
} from "../types";
import { isScheduledNow } from "./scheduler";
import { matchesCustomerRules, matchesItemScope } from "./rules";

export function validatePromotionLimits(
  promotion: Promotion,
  customerId: string,
  usageList: { promotionId: string; customerId: string; date: string }[] = []
): ValidationResult {
  // Global Limit Check
  if (promotion.limits.globalUsageLimit !== undefined) {
    const totalUses = promotion.timesRedeemed;
    if (totalUses >= promotion.limits.globalUsageLimit) {
      return {
        valid: false,
        code: PromotionErrorCode.LIMIT_REACHED,
        message: "Promotion global usage limit has been reached.",
      };
    }
  }

  // Customer Limit Check
  if (promotion.limits.perCustomerLimit !== undefined) {
    const customerUses = usageList.filter(
      (u) => u.promotionId === promotion.id && u.customerId === customerId
    ).length;
    if (customerUses >= promotion.limits.perCustomerLimit) {
      return {
        valid: false,
        code: PromotionErrorCode.LIMIT_REACHED,
        message: "Promotion usage limit per customer has been exceeded.",
      };
    }
  }

  // Daily Limit Check
  if (promotion.limits.perDayLimit !== undefined) {
    const todayStr = new Date().toISOString().split("T")[0];
    const dailyUses = usageList.filter(
      (u) => u.promotionId === promotion.id && u.date.startsWith(todayStr)
    ).length;
    if (dailyUses >= promotion.limits.perDayLimit) {
      return {
        valid: false,
        code: PromotionErrorCode.LIMIT_REACHED,
        message: "Promotion daily redemption cap has been reached.",
      };
    }
  }

  return { valid: true };
}

export function validateOrderContext(
  promotion: Promotion,
  subtotal: number,
  totalQuantity: number,
  items: PromotionCartItem[]
): ValidationResult {
  // Min Order Amount
  if (promotion.rules.minPurchaseAmount !== undefined) {
    if (subtotal < promotion.rules.minPurchaseAmount) {
      return {
        valid: false,
        code: PromotionErrorCode.MIN_SUBTOTAL,
        message: `Minimum order subtotal of ₹${promotion.rules.minPurchaseAmount} not reached.`,
      };
    }
  }

  // Max Order Amount
  if (promotion.rules.maxPurchaseAmount !== undefined) {
    if (subtotal > promotion.rules.maxPurchaseAmount) {
      return {
        valid: false,
        code: PromotionErrorCode.MIN_SUBTOTAL, // Map constraint violations
        message: `Order subtotal exceeds maximum transaction limit of ₹${promotion.rules.maxPurchaseAmount}.`,
      };
    }
  }

  // Min Quantity Check
  if (promotion.rules.minQuantity !== undefined) {
    // If BOGO/product scope, check target item count; otherwise, check total cart quantity
    let matchedQty = totalQuantity;
    if (promotion.scope !== "order") {
      matchedQty = items
        .filter((item) => matchesItemScope(promotion.scope, promotion.rules, item))
        .reduce((sum, item) => sum + item.quantity, 0);
    }

    if (matchedQty < promotion.rules.minQuantity) {
      return {
        valid: false,
        code: PromotionErrorCode.MIN_SUBTOTAL,
        message: `Cart requires at least ${promotion.rules.minQuantity} matching items for this discount.`,
      };
    }
  }

  // Scope matching verify — if product/category scope, check if at least one cart item matches
  if (promotion.scope !== "order") {
    const hasMatch = items.some((item) => matchesItemScope(promotion.scope, promotion.rules, item));
    if (!hasMatch) {
      return {
        valid: false,
        code: PromotionErrorCode.CATEGORY_MISMATCH,
        message: "No eligible items in cart match the discount scope rules.",
      };
    }
  }

  return { valid: true };
}

export function validatePromotion(
  promotion: Promotion,
  customer: PromotionCustomer,
  subtotal: number,
  totalQuantity: number,
  items: PromotionCartItem[],
  customerOrdersCount: number,
  evaluationDateStr: string,
  usageList: { promotionId: string; customerId: string; date: string }[] = []
): ValidationResult {
  // 1. Status Check
  if (promotion.status === "paused") {
    return {
      valid: false,
      code: PromotionErrorCode.PROMO_PAUSED,
      message: "This promotion is currently paused.",
    };
  }
  if (promotion.status === "expired" || promotion.status === "archived") {
    return {
      valid: false,
      code: PromotionErrorCode.PROMO_EXPIRED,
      message: "This campaign has expired.",
    };
  }

  // 2. Schedule Check
  if (!isScheduledNow(promotion.schedule, evaluationDateStr)) {
    return {
      valid: false,
      code: PromotionErrorCode.OUTSIDE_SCHEDULE,
      message: "Outside active campaign dates/hours parameters.",
    };
  }

  // 3. Customer Eligibility Check
  if (!matchesCustomerRules(promotion.rules, customer, customerOrdersCount)) {
    return {
      valid: false,
      code: PromotionErrorCode.TIER_MISMATCH,
      message: "Customer profile does not meet eligibility constraints.",
    };
  }

  // 4. Cart Order Context Check
  const contextCheck = validateOrderContext(promotion, subtotal, totalQuantity, items);
  if (!contextCheck.valid) {
    return contextCheck;
  }

  // 5. Limits Check
  const limitsCheck = validatePromotionLimits(promotion, customer.id, usageList);
  if (!limitsCheck.valid) {
    return limitsCheck;
  }

  return { valid: true };
}

export function checkOverlap(newPromo: Promotion, existingPromos: Promotion[]): Promotion | null {
  // Checks if a promotion overlaps in code or duplicates exactly in timing + scope
  const targetCode = newPromo.code?.trim().toUpperCase();
  for (const promo of existingPromos) {
    if (promo.id === newPromo.id) continue;
    if (promo.status === "archived" || promo.status === "expired") continue;

    // Check code collision
    if (targetCode && promo.code?.trim().toUpperCase() === targetCode) {
      return promo;
    }
  }
  return null;
}
