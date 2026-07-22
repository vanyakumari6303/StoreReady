// ─────────────────────────────────────────────────────────────
// StoreReady Core — Validation Types & IValidationRule
// ─────────────────────────────────────────────────────────────

export interface ValidationError {
  field: string;
  code: string;
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
}

export interface IValidationRule<T = unknown> {
  validate(value: T, field: string): ValidationError | null;
}
