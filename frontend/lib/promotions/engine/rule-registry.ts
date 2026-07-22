import { Promotion, PromotionExecutionContext, ValidationResult, PromotionErrorCode } from "../types";
import { matchesCustomerRules, matchesItemScope } from "./rules";
import { isScheduledNow } from "./scheduler";

export interface IPromotionRule {
  name: string;
  evaluate(promotion: Promotion, context: PromotionExecutionContext): ValidationResult;
}

export class MinimumSubtotalRule implements IPromotionRule {
  public name = "MinimumSubtotalRule";
  public evaluate(promotion: Promotion, context: PromotionExecutionContext): ValidationResult {
    const subtotal = context.cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    if (promotion.rules.minPurchaseAmount !== undefined) {
      if (subtotal < promotion.rules.minPurchaseAmount) {
        return {
          valid: false,
          code: PromotionErrorCode.MIN_SUBTOTAL,
          message: `Minimum purchase total of ₹${promotion.rules.minPurchaseAmount} not met.`,
        };
      }
    }
    return { valid: true };
  }
}

export class CustomerTierRule implements IPromotionRule {
  public name = "CustomerTierRule";
  public evaluate(promotion: Promotion, context: PromotionExecutionContext): ValidationResult {
    if (promotion.rules.targetLoyaltyTiers && promotion.rules.targetLoyaltyTiers.length > 0) {
      const tier = context.customer.loyaltyTier || "bronze";
      if (!promotion.rules.targetLoyaltyTiers.includes(tier.toLowerCase())) {
        return {
          valid: false,
          code: PromotionErrorCode.TIER_MISMATCH,
          message: `Required loyalty tiers: ${promotion.rules.targetLoyaltyTiers.join(", ")}.`,
        };
      }
    }
    return { valid: true };
  }
}

export class CategoryRule implements IPromotionRule {
  public name = "CategoryRule";
  public evaluate(promotion: Promotion, context: PromotionExecutionContext): ValidationResult {
    if (promotion.scope === "category" && promotion.rules.targetCategories && promotion.rules.targetCategories.length > 0) {
      const hasMatch = context.cart.some((item) => matchesItemScope("category", promotion.rules, item));
      if (!hasMatch) {
        return {
          valid: false,
          code: PromotionErrorCode.CATEGORY_MISMATCH,
          message: `Promotion scope requires items in categories: ${promotion.rules.targetCategories.join(", ")}.`,
        };
      }
    }
    return { valid: true };
  }
}

export class BrandRule implements IPromotionRule {
  public name = "BrandRule";
  public evaluate(promotion: Promotion, context: PromotionExecutionContext): ValidationResult {
    if (promotion.scope === "brand" && promotion.rules.targetBrands && promotion.rules.targetBrands.length > 0) {
      const hasMatch = context.cart.some((item) => matchesItemScope("brand", promotion.rules, item));
      if (!hasMatch) {
        return {
          valid: false,
          code: PromotionErrorCode.CATEGORY_MISMATCH,
          message: "No matching items for the target brands exist in the cart.",
        };
      }
    }
    return { valid: true };
  }
}

export class SupplierRule implements IPromotionRule {
  public name = "SupplierRule";
  public evaluate(promotion: Promotion, context: PromotionExecutionContext): ValidationResult {
    if (promotion.scope === "supplier" && promotion.rules.targetSuppliers && promotion.rules.targetSuppliers.length > 0) {
      const hasMatch = context.cart.some((item) => matchesItemScope("supplier", promotion.rules, item));
      if (!hasMatch) {
        return {
          valid: false,
          code: PromotionErrorCode.CATEGORY_MISMATCH,
          message: "No matching items for the target suppliers exist in the cart.",
        };
      }
    }
    return { valid: true };
  }
}

export class CouponRule implements IPromotionRule {
  public name = "CouponRule";
  public evaluate(promotion: Promotion, context: PromotionExecutionContext): ValidationResult {
    if (promotion.isCoupon && promotion.code) {
      const inputCoupon = context.coupon?.trim().toUpperCase();
      const codeTarget = promotion.code.trim().toUpperCase();
      if (!inputCoupon || inputCoupon !== codeTarget) {
        return {
          valid: false,
          code: PromotionErrorCode.INVALID_COUPON,
          message: "A valid coupon code is required for this promotion.",
        };
      }
    }
    return { valid: true };
  }
}

export class BirthdayRule implements IPromotionRule {
  public name = "BirthdayRule";
  public evaluate(promotion: Promotion, context: PromotionExecutionContext): ValidationResult {
    if (promotion.rules.birthdayMonthCheck && context.customer.birthday) {
      const parts = context.customer.birthday.split("-");
      const birthMonthIdx = parts.length === 3 ? parseInt(parts[1], 10) - 1 : parseInt(parts[0], 10) - 1;
      const currentMonthIdx = new Date(context.date).getMonth();
      if (birthMonthIdx !== currentMonthIdx) {
        return {
          valid: false,
          code: PromotionErrorCode.TIER_MISMATCH,
          message: "Birthday month does not match current scheduling context.",
        };
      }
    }
    return { valid: true };
  }
}

export class ScheduleRule implements IPromotionRule {
  public name = "ScheduleRule";
  public evaluate(promotion: Promotion, context: PromotionExecutionContext): ValidationResult {
    if (!isScheduledNow(promotion.schedule, context.date)) {
      return {
        valid: false,
        code: PromotionErrorCode.OUTSIDE_SCHEDULE,
        message: "Promotion schedule boundaries do not match checkout timestamp.",
      };
    }
    return { valid: true };
  }
}

export class WalletRule implements IPromotionRule {
  public name = "WalletRule";
  public evaluate(promotion: Promotion, context: PromotionExecutionContext): ValidationResult {
    if (promotion.rules.minWalletBalance !== undefined) {
      const balance = context.customer.walletBalance || 0;
      if (balance < promotion.rules.minWalletBalance) {
        return {
          valid: false,
          code: PromotionErrorCode.TIER_MISMATCH,
          message: `Minimum wallet balance of ₹${promotion.rules.minWalletBalance} required.`,
        };
      }
    }
    return { valid: true };
  }
}

class PromotionRuleRegistry {
  private rules: IPromotionRule[] = [];

  constructor() {
    this.register(new ScheduleRule());
    this.register(new CouponRule());
    this.register(new MinimumSubtotalRule());
    this.register(new CustomerTierRule());
    this.register(new CategoryRule());
    this.register(new BrandRule());
    this.register(new SupplierRule());
    this.register(new BirthdayRule());
    this.register(new WalletRule());
  }

  public register(rule: IPromotionRule) {
    this.rules.push(rule);
  }

  public evaluateAll(promotion: Promotion, context: PromotionExecutionContext): ValidationResult {
    for (const rule of this.rules) {
      const result = rule.evaluate(promotion, context);
      if (!result.valid) {
        return result;
      }
    }
    return { valid: true };
  }
}

export const ruleRegistry = new PromotionRuleRegistry();
export { PromotionRuleRegistry };
