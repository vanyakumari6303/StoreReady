// ─────────────────────────────────────────────────────────────
// StoreReady Core — Extended Result<T> Envelope
// Production-grade result wrapper with tracing and metadata
// ─────────────────────────────────────────────────────────────

export interface PlatformError {
  code: string;       // e.g. "CRM-401", "FIN-502"
  message: string;
  field?: string;     // For field-level validation errors
  details?: Record<string, unknown>;
}

/**
 * Standard result envelope returned by every StoreReady engine.
 *
 * - success: true → data is populated
 * - success: false → error is populated
 * - correlationId: ties request → logs → audit → events
 * - durationMs: execution time for performance tracking
 * - metadata: extensible bag for paging, warnings, cache status, retry counts
 */
export interface Result<T = unknown> {
  success: boolean;
  data?: T;
  error?: PlatformError;
  correlationId?: string;
  durationMs?: number;
  metadata?: Record<string, unknown>;
  // Legacy compat fields (Phase 15.1) — kept for backward compatibility
  errorCode?: string;
  message?: string;
}

// ───── Factory Functions ─────

export function ok<T>(
  data: T,
  opts?: { correlationId?: string; durationMs?: number; metadata?: Record<string, unknown> }
): Result<T> {
  return {
    success: true,
    data,
    correlationId: opts?.correlationId,
    durationMs: opts?.durationMs,
    metadata: opts?.metadata,
  };
}

export function err<T = unknown>(
  code: string,
  message: string,
  opts?: { field?: string; details?: Record<string, unknown>; correlationId?: string; durationMs?: number }
): Result<T> {
  return {
    success: false,
    error: { code, message, field: opts?.field, details: opts?.details },
    errorCode: code,        // Legacy compat
    message,                // Legacy compat
    correlationId: opts?.correlationId,
    durationMs: opts?.durationMs,
  };
}

/** @deprecated Use ok() — kept for Phase 15 backward compatibility */
export function successResult<T>(data: T): Result<T> {
  return ok(data);
}

/** @deprecated Use err() — kept for Phase 15 backward compatibility */
export function failureResult<T = unknown>(errorCode: string, message: string): Result<T> {
  return err<T>(errorCode, message);
}

// ───── Type Guards ─────

export function isOk<T>(result: Result<T>): result is Result<T> & { data: T } {
  return result.success === true;
}

export function isErr<T>(result: Result<T>): result is Result<T> & { error: PlatformError } {
  return result.success === false;
}

// ───── Combinators ─────

/** Maps over a successful result, leaving errors untouched */
export function mapResult<T, U>(result: Result<T>, fn: (data: T) => U): Result<U> {
  if (!result.success || result.data === undefined) {
    return result as unknown as Result<U>;
  }
  return { ...result, data: fn(result.data) };
}

/** Chains two result-returning operations */
export function chainResult<T, U>(result: Result<T>, fn: (data: T) => Result<U>): Result<U> {
  if (!result.success || result.data === undefined) {
    return result as unknown as Result<U>;
  }
  return fn(result.data);
}
