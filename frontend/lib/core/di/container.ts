// ─────────────────────────────────────────────────────────────
// StoreReady Core — DI Container
// Symbol-keyed dependency injection (NestJS-style, no decorators)
// ─────────────────────────────────────────────────────────────

type Factory<T> = () => T;

interface Registration<T = unknown> {
  singleton: boolean;
  factory: Factory<T>;
  instance?: T;
}

/**
 * Lightweight dependency injection container.
 *
 * Usage:
 *   container.registerSingleton(TOKENS.Logger, new ConsoleLogger());
 *   container.register(TOKENS.CrmRepository, () => new LocalCrmRepository());
 *   const logger = container.resolve<ILogger>(TOKENS.Logger);
 */
export class ServiceContainer {
  private registrations = new Map<symbol, Registration<unknown>>();

  /**
   * Registers a lazy factory. A new instance is created on every resolve().
   */
  register<T>(token: symbol, factory: Factory<T>): void {
    this.registrations.set(token, { singleton: false, factory });
  }

  /**
   * Registers a singleton. The same instance is returned on every resolve().
   */
  registerSingleton<T>(token: symbol, instance: T): void {
    this.registrations.set(token, {
      singleton: true,
      factory: () => instance,
      instance,
    });
  }

  /**
   * Registers a singleton using a factory (lazy initialization).
   * The factory is called once on first resolve().
   */
  registerLazySingleton<T>(token: symbol, factory: Factory<T>): void {
    this.registrations.set(token, { singleton: true, factory });
  }

  /**
   * Resolves a registered service by its token.
   * Throws DI_RESOLUTION_FAILED if the token is not registered.
   */
  resolve<T>(token: symbol): T {
    const reg = this.registrations.get(token);
    if (!reg) {
      const name = token.description ?? String(token);
      throw new Error(`[CORE-014] DI resolution failed: token '${name}' is not registered.`);
    }

    if (reg.singleton) {
      if (reg.instance === undefined) {
        reg.instance = reg.factory();
      }
      return reg.instance as T;
    }

    return reg.factory() as T;
  }

  /** Returns true if the token has a registration. */
  has(token: symbol): boolean {
    return this.registrations.has(token);
  }

  /** Removes a registration. Useful for testing/overrides. */
  unregister(token: symbol): void {
    this.registrations.delete(token);
  }

  /** Resets all registrations (test cleanup). */
  reset(): void {
    this.registrations.clear();
  }

  /** Returns all registered token descriptions for diagnostics. */
  diagnostics(): string[] {
    return Array.from(this.registrations.keys()).map(
      (s) => s.description ?? String(s)
    );
  }
}

/** Global default container — used by inject() helper. */
export const defaultContainer = new ServiceContainer();

// ── Register Default Standard Platform Implementations ──
import { TOKENS } from "./service-registry";
import { defaultLogger } from "../logging/logger";
import { defaultClock } from "../time/clock";
import { defaultIdGenerator } from "../ids/id-generator";
import { defaultStorageProvider } from "../storage/storage-provider";
import { defaultConfigRegistry } from "../config/config-registry";
import { defaultEventBus } from "../events/event-bus";
import { ValidationEngine } from "../validation/validation-engine";
import { BenchmarkSuite } from "../benchmark/benchmark-runner";

defaultContainer.registerSingleton(TOKENS.Logger, defaultLogger);
defaultContainer.registerSingleton(TOKENS.Clock, defaultClock);
defaultContainer.registerSingleton(TOKENS.IdGenerator, defaultIdGenerator);
defaultContainer.registerSingleton(TOKENS.StorageProvider, defaultStorageProvider);
defaultContainer.registerSingleton(TOKENS.ConfigRegistry, defaultConfigRegistry);
defaultContainer.registerSingleton(TOKENS.EventBus, defaultEventBus);
defaultContainer.register(TOKENS.ValidationEngine, () => new ValidationEngine());
defaultContainer.register(TOKENS.BenchmarkRunner, () => new BenchmarkSuite());

