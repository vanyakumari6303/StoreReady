// ─────────────────────────────────────────────────────────────
// CRM Engine Validators (Adopted)
// ─────────────────────────────────────────────────────────────

import { LoyaltyProfile } from "../types";
import { inject, TOKENS, ValidationEngine, IValidationRule, ValidationError } from "../../core";

export interface CrmValidationResult {
  valid: boolean;
  errors: string[];
}

export class CustomRequiredRule implements IValidationRule<unknown> {
  constructor(private customMessage: string) {}
  validate(value: unknown, field: string): ValidationError | null {
    if (value === null || value === undefined || value === "") {
      return { field, code: "REQUIRED", message: this.customMessage };
    }
    return null;
  }
}

export class CustomNonNegativeRule implements IValidationRule<number> {
  constructor(private customMessage: string) {}
  validate(value: number, field: string): ValidationError | null {
    if (typeof value === "number" && value < 0) {
      return { field, code: "NON_NEGATIVE", message: this.customMessage };
    }
    return null;
  }
}

/**
 * Validates customer CRM properties before updating states using core ValidationEngine.
 */
export function validateCustomerProfile(
  profile: LoyaltyProfile
): CrmValidationResult {
  const engine = inject<ValidationEngine>(TOKENS.ValidationEngine)
    .addRule("customerId", new CustomRequiredRule("Customer reference ID is missing."))
    .addRule("tenantId", new CustomRequiredRule("Tenant ID is missing."))
    .addRule("points", new CustomNonNegativeRule("Loyalty points balance cannot be negative."))
    .addRule("walletBalance", new CustomNonNegativeRule("Wallet balance cannot be negative."));

  const res = engine.validate(profile as unknown as Record<string, unknown>);
  return {
    valid: res.valid,
    errors: res.errors.map(e => e.message),
  };
}
