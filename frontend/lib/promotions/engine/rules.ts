import { PromotionRules, PromotionCustomer, PromotionCartItem } from "../types";

export function matchesCustomerRules(
  rules: PromotionRules,
  customer: PromotionCustomer,
  customerOrdersCount: number
): boolean {
  // First order check
  if (rules.onlyFirstOrder && customerOrdersCount > 0) {
    return false;
  }

  // Returning customer check
  if (rules.onlyReturningCustomer && customerOrdersCount === 0) {
    return false;
  }

  // Loyalty Tier check
  if (rules.targetLoyaltyTiers && rules.targetLoyaltyTiers.length > 0) {
    const customerTier = customer.loyaltyTier || "bronze";
    if (!rules.targetLoyaltyTiers.includes(customerTier.toLowerCase())) {
      return false;
    }
  }

  // Customer segment check
  if (rules.targetCustomerSegments && rules.targetCustomerSegments.length > 0) {
    const customerSegment = customer.segment || "";
    if (!rules.targetCustomerSegments.includes(customerSegment.toLowerCase())) {
      return false;
    }
  }

  // GST customer check
  if (rules.requireGst && (!customer.address?.includes("GST") && !customer.id)) { // basic fallback check
    return false;
  }

  // Wallet balance limit
  if (rules.minWalletBalance !== undefined) {
    const balance = customer.walletBalance || 0;
    if (balance < rules.minWalletBalance) {
      return false;
    }
  }

  // Birthday Month check
  if (rules.birthdayMonthCheck && customer.birthday) {
    // Expected format: YYYY-MM-DD or MM-DD
    const parts = customer.birthday.split("-");
    const birthMonthIdx = parts.length === 3 ? parseInt(parts[1], 10) - 1 : parseInt(parts[0], 10) - 1;
    const currentMonthIdx = new Date().getMonth();
    if (birthMonthIdx !== currentMonthIdx) {
      return false;
    }
  }

  return true;
}

export function matchesItemScope(
  scope: string,
  rules: PromotionRules,
  item: PromotionCartItem
): boolean {
  if (scope === "order") return true;

  if (scope === "product") {
    if (rules.targetProducts && rules.targetProducts.length > 0) {
      return rules.targetProducts.includes(item.productId);
    }
  }

  if (scope === "category") {
    if (rules.targetCategories && rules.targetCategories.length > 0 && item.categoryId) {
      const normalizedCategories = rules.targetCategories.map((c) => c.toLowerCase());
      return normalizedCategories.includes(item.categoryId.toLowerCase());
    }
  }

  if (scope === "brand") {
    if (rules.targetBrands && rules.targetBrands.length > 0 && item.brandId) {
      return rules.targetBrands.includes(item.brandId);
    }
  }

  if (scope === "supplier") {
    if (rules.targetSuppliers && rules.targetSuppliers.length > 0 && item.supplierId) {
      return rules.targetSuppliers.includes(item.supplierId);
    }
  }

  return false;
}
