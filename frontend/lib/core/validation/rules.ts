// ─────────────────────────────────────────────────────────────
// StoreReady Core — Built-in Validation Rules
// Reusable across every module — CRM, Finance, POS, Admin, etc.
// ─────────────────────────────────────────────────────────────

import { IValidationRule, ValidationError } from "./validator";

// ───── Required ─────

export class RequiredRule implements IValidationRule<unknown> {
  validate(value: unknown, field: string): ValidationError | null {
    if (value === null || value === undefined || value === "") {
      return { field, code: "REQUIRED", message: `${field} is required.` };
    }
    return null;
  }
}

// ───── Email ─────

export class EmailRule implements IValidationRule<string> {
  private static PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  validate(value: string, field: string): ValidationError | null {
    if (value && !EmailRule.PATTERN.test(value)) {
      return { field, code: "INVALID_EMAIL", message: `${field} must be a valid email address.` };
    }
    return null;
  }
}

// ───── String Length ─────

export class MinLengthRule implements IValidationRule<string> {
  constructor(private min: number) {}
  validate(value: string, field: string): ValidationError | null {
    if (value && value.length < this.min) {
      return { field, code: "MIN_LENGTH", message: `${field} must be at least ${this.min} characters.` };
    }
    return null;
  }
}

export class MaxLengthRule implements IValidationRule<string> {
  constructor(private max: number) {}
  validate(value: string, field: string): ValidationError | null {
    if (value && value.length > this.max) {
      return { field, code: "MAX_LENGTH", message: `${field} must be at most ${this.max} characters.` };
    }
    return null;
  }
}

// ───── Numbers ─────

export class PositiveNumberRule implements IValidationRule<number> {
  validate(value: number, field: string): ValidationError | null {
    if (typeof value === "number" && value <= 0) {
      return { field, code: "POSITIVE_NUMBER", message: `${field} must be greater than zero.` };
    }
    return null;
  }
}

export class NonNegativeRule implements IValidationRule<number> {
  validate(value: number, field: string): ValidationError | null {
    if (typeof value === "number" && value < 0) {
      return { field, code: "NON_NEGATIVE", message: `${field} must be zero or greater.` };
    }
    return null;
  }
}

export class RangeRule implements IValidationRule<number> {
  constructor(private min: number, private max: number) {}
  validate(value: number, field: string): ValidationError | null {
    if (typeof value === "number" && (value < this.min || value > this.max)) {
      return { field, code: "OUT_OF_RANGE", message: `${field} must be between ${this.min} and ${this.max}.` };
    }
    return null;
  }
}

export class CurrencyRule implements IValidationRule<number> {
  constructor(private min = 0, private max = 99_999_999) {}
  validate(value: number, field: string): ValidationError | null {
    if (typeof value === "number" && (value < this.min || value > this.max)) {
      return {
        field, code: "CURRENCY_RANGE",
        message: `${field} must be between ₹${this.min.toLocaleString("en-IN")} and ₹${this.max.toLocaleString("en-IN")}.`,
      };
    }
    return null;
  }
}

// ───── UUID ─────

export class UUIDRule implements IValidationRule<string> {
  private static PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  validate(value: string, field: string): ValidationError | null {
    if (value && !UUIDRule.PATTERN.test(value)) {
      return { field, code: "INVALID_UUID", message: `${field} must be a valid UUID v4.` };
    }
    return null;
  }
}

// ───── Date ─────

export class DateRule implements IValidationRule<string> {
  validate(value: string, field: string): ValidationError | null {
    if (value && isNaN(Date.parse(value))) {
      return { field, code: "INVALID_DATE", message: `${field} must be a valid ISO-8601 date.` };
    }
    return null;
  }
}

export class FutureDateRule implements IValidationRule<string> {
  validate(value: string, field: string): ValidationError | null {
    if (value && new Date(value) <= new Date()) {
      return { field, code: "PAST_DATE", message: `${field} must be a future date.` };
    }
    return null;
  }
}

// ───── Enum ─────

export class EnumRule<T extends string> implements IValidationRule<T> {
  constructor(private allowed: T[]) {}
  validate(value: T, field: string): ValidationError | null {
    if (value && !this.allowed.includes(value)) {
      return {
        field, code: "INVALID_ENUM",
        message: `${field} must be one of: ${this.allowed.join(", ")}.`,
      };
    }
    return null;
  }
}

// ───── Regex ─────

export class RegexRule implements IValidationRule<string> {
  constructor(private pattern: RegExp, private errorMessage: string) {}
  validate(value: string, field: string): ValidationError | null {
    if (value && !this.pattern.test(value)) {
      return { field, code: "PATTERN_MISMATCH", message: this.errorMessage };
    }
    return null;
  }
}

// ───── Composite Rule ─────
// Groups multiple rules — all are evaluated; returns first error only.

export class CompositeRule<T = unknown> implements IValidationRule<T> {
  private rules: IValidationRule<T>[];

  constructor(...rules: IValidationRule<T>[]) {
    this.rules = rules;
  }

  validate(value: T, field: string): ValidationError | null {
    for (const rule of this.rules) {
      const error = rule.validate(value, field);
      if (error) return error;
    }
    return null;
  }
}
