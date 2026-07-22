// ─────────────────────────────────────────────────────────────
// StoreReady Core — Domain Exceptions
// Typed error classes for engines and repositories
// ─────────────────────────────────────────────────────────────

import { ValidationError } from "../validation/validator";

/**
 * Base domain exception — wraps an error code with a stack trace.
 * Engines should catch these and convert to Result<T> at boundaries.
 */
export class DomainException extends Error {
  public readonly code: string;
  public readonly details?: Record<string, unknown>;

  constructor(code: string, message: string, details?: Record<string, unknown>) {
    super(message);
    this.name = "DomainException";
    this.code = code;
    this.details = details;
    // Maintains proper prototype chain in TypeScript
    Object.setPrototypeOf(this, DomainException.prototype);
  }
}

/**
 * Thrown when validation rules fail.
 * Contains the full list of field-level errors.
 */
export class ValidationException extends DomainException {
  public readonly validationErrors: ValidationError[];

  constructor(errors: ValidationError[]) {
    const summary = errors.map((e) => `${e.field}: ${e.message}`).join("; ");
    super("CORE-001", `Validation failed: ${summary}`);
    this.name = "ValidationException";
    this.validationErrors = errors;
    Object.setPrototypeOf(this, ValidationException.prototype);
  }
}

/**
 * Thrown when a resource cannot be found in the repository.
 */
export class NotFoundException extends DomainException {
  constructor(resource: string, id: string, code = "CORE-002") {
    super(code, `${resource} with id '${id}' was not found.`);
    this.name = "NotFoundException";
    Object.setPrototypeOf(this, NotFoundException.prototype);
  }
}

/**
 * Thrown when a user does not have permission to perform an action.
 */
export class ForbiddenException extends DomainException {
  constructor(message = "Access denied.", code = "CORE-005") {
    super(code, message);
    this.name = "ForbiddenException";
    Object.setPrototypeOf(this, ForbiddenException.prototype);
  }
}
