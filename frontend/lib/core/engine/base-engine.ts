// ─────────────────────────────────────────────────────────────
// StoreReady Core — Base Engine
// Abstract engine class providing correlation IDs, timing,
// logging, audit hooks, and exception-to-Result conversion
// ─────────────────────────────────────────────────────────────

import { Result, ok, err } from "../result/result";
import { ILogger, defaultLogger } from "../logging/logger";
import { IClock, defaultClock } from "../time/clock";
import { IIdGenerator, defaultIdGenerator } from "../ids/id-generator";
import { ValidationEngine } from "../validation/validation-engine";
import { ValidationException, DomainException } from "../result/exceptions";

export interface BaseEngineDependencies {
  logger?: ILogger;
  clock?: IClock;
  idGenerator?: IIdGenerator;
  moduleName?: string;
}

/**
 * BaseEngine — the common execution harness for every StoreReady engine.
 *
 * Subclass usage:
 *   class CrmEngine extends BaseEngine {
 *     async getCustomer(tenantId: string, id: string): Promise<Result<Customer>> {
 *       return this.execute("getCustomer", async () => {
 *         const customer = await this.repository.findById(tenantId, id);
 *         if (!customer) throw new NotFoundException("Customer", id, "CRM-400");
 *         return customer;
 *       });
 *     }
 *   }
 *
 * Automatic behaviors per execute() call:
 *   ✓ Generates correlationId
 *   ✓ Starts execution timer
 *   ✓ Logs operation start (debug)
 *   ✓ Runs operation fn
 *   ✓ Logs success with durationMs (info)
 *   ✓ Logs audit event (audit)
 *   ✓ Catches DomainException → Result<T> failure
 *   ✓ Catches ValidationException → Result<T> with CORE-001
 *   ✓ Catches unknown errors → Result<T> with CORE-007
 */
export abstract class BaseEngine {
  protected logger: ILogger;
  protected clock: IClock;
  protected idGenerator: IIdGenerator;
  protected moduleName: string;

  constructor(deps: BaseEngineDependencies = {}) {
    this.logger = deps.logger ?? defaultLogger;
    this.clock = deps.clock ?? defaultClock;
    this.idGenerator = deps.idGenerator ?? defaultIdGenerator;
    this.moduleName = deps.moduleName ?? this.constructor.name;

    // Scope logger to this engine's module
    this.logger = this.logger.child({ module: this.moduleName });
  }

  /**
   * Core execution wrapper. Every public engine method should call this.
   *
   * @param operationName  Human-readable name used in logs
   * @param fn             The async business logic operation
   */
  protected async execute<T>(
    operationName: string,
    fn: () => Promise<T>
  ): Promise<Result<T>> {
    const correlationId = this.idGenerator.newId("corr");
    const start = this.clock.timestamp();

    this.logger.debug(`→ ${operationName}`, { correlationId, action: operationName });

    try {
      const data = await fn();
      const durationMs = this.clock.timestamp() - start;

      this.logger.info(`✓ ${operationName}`, { correlationId, action: operationName, durationMs });

      // Automatic audit trail for every successful operation
      this.logger.audit(`COMPLETED: ${this.moduleName}.${operationName}`, {
        correlationId,
        action: operationName,
        durationMs,
      });

      return ok(data, { correlationId, durationMs });

    } catch (error) {
      const durationMs = this.clock.timestamp() - start;

      if (error instanceof ValidationException) {
        const fields = error.validationErrors.map((e) => e.field).join(", ");
        this.logger.warn(`✗ ${operationName} — validation failed: ${fields}`, {
          correlationId, action: operationName, durationMs,
          data: { errors: error.validationErrors },
        });
        return err("CORE-001", error.message, { correlationId, durationMs });
      }

      if (error instanceof DomainException) {
        this.logger.warn(`✗ ${operationName} — ${error.code}: ${error.message}`, {
          correlationId, action: operationName, durationMs,
        });
        return err(error.code, error.message, { correlationId, durationMs });
      }

      const message = error instanceof Error ? error.message : "Unknown error.";
      this.logger.error(`✗ ${operationName} — unhandled: ${message}`, {
        correlationId, action: operationName, durationMs,
        data: { stack: error instanceof Error ? error.stack : undefined },
      });
      return err("CORE-007", `Operation '${operationName}' failed: ${message}`, {
        correlationId, durationMs,
      });
    }
  }

  /**
   * Convenience method: validates data and throws ValidationException on failure.
   * Call inside execute() fn to short-circuit bad input.
   */
  protected validate(engine: ValidationEngine, data: Record<string, unknown>): void {
    engine.validateOrThrow(data);
  }
}
