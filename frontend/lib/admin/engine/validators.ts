// ─────────────────────────────────────────────────────────────
// Admin Engine Input Validators (Adopted)
// ─────────────────────────────────────────────────────────────

import { inject, TOKENS, ValidationEngine, IValidationRule, ValidationError } from "../../core";

export interface AdminValidationResult {
  valid: boolean;
  errors: string[];
}

export class CustomRequiredRule implements IValidationRule<unknown> {
  constructor(private customMessage: string) {}
  validate(value: unknown, field: string): ValidationError | null {
    if (value === null || value === undefined || (typeof value === "string" && value.trim().length === 0)) {
      return { field, code: "REQUIRED", message: this.customMessage };
    }
    return null;
  }
}

export class CustomEmailRule implements IValidationRule<string> {
  private static PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  validate(value: string, field: string): ValidationError | null {
    if (!value || !CustomEmailRule.PATTERN.test(value)) {
      return { field, code: "INVALID_EMAIL", message: "Invalid Email format." };
    }
    return null;
  }
}

/**
 * Validates user profile fields using core ValidationEngine.
 */
export function validateUserProfile(email: string, name: string): AdminValidationResult {
  const engine = inject<ValidationEngine>(TOKENS.ValidationEngine)
    .addRule("name", new CustomRequiredRule("User profile name cannot be empty."))
    .addRule("email", new CustomEmailRule());

  const res = engine.validate({ name, email });
  return {
    valid: res.valid,
    errors: res.errors.map((e) => e.message),
  };
}

export { validateUserProfile as validateUserInputs };
