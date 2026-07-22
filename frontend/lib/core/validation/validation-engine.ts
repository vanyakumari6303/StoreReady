// ─────────────────────────────────────────────────────────────
// StoreReady Core — Validation Engine
// Fluent builder for composing field-level validation chains
// ─────────────────────────────────────────────────────────────

import { IValidationRule, ValidationError, ValidationResult } from "./validator";
import { ValidationException } from "../result/exceptions";

type FieldRules = Array<{ field: string; rule: IValidationRule<unknown> }>;

/**
 * Fluent validation engine.
 *
 * Usage:
 *   const engine = new ValidationEngine()
 *     .addRule("email", new CompositeRule(new RequiredRule(), new EmailRule(), new MaxLengthRule(200)))
 *     .addRule("amount", new CompositeRule(new RequiredRule(), new CurrencyRule(0, 100_000)));
 *
 *   const result = engine.validate(data);
 *   // result.valid, result.errors
 */
export class ValidationEngine {
  private fieldRules: FieldRules = [];

  /** Adds a validation rule for the given field. Chainable. */
  addRule<T = unknown>(field: string, rule: IValidationRule<T>): this {
    this.fieldRules.push({ field, rule });
    return this;
  }

  /**
   * Evaluates all rules against the provided data object.
   * Collects ALL errors (does not stop at first failure).
   */
  validate(data: Record<string, unknown>): ValidationResult {
    const errors: ValidationError[] = [];

    for (const { field, rule } of this.fieldRules) {
      const value = data[field];
      const error = rule.validate(value, field);
      if (error) errors.push(error);
    }

    return { valid: errors.length === 0, errors };
  }

  /**
   * Validates and throws ValidationException if any rules fail.
   * Useful inside BaseEngine.execute() to short-circuit on bad input.
   */
  validateOrThrow(data: Record<string, unknown>): void {
    const result = this.validate(data);
    if (!result.valid) {
      throw new ValidationException(result.errors);
    }
  }

  /** Returns a new ValidationEngine with all current rules (clone). */
  clone(): ValidationEngine {
    const engine = new ValidationEngine();
    engine.fieldRules = [...this.fieldRules];
    return engine;
  }
}
