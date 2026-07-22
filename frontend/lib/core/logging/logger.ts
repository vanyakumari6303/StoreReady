// ─────────────────────────────────────────────────────────────
// StoreReady Core — Structured Logger
// ILogger interface + ConsoleLogger + NoopLogger
// ─────────────────────────────────────────────────────────────

export type LogLevel = "DEBUG" | "INFO" | "WARNING" | "ERROR" | "SECURITY" | "AUDIT";

export interface LogContext {
  correlationId?: string;
  requestId?: string;
  traceId?: string;
  userId?: string;
  tenantId?: string;
  module?: string;
  action?: string;
  durationMs?: number;
  data?: Record<string, unknown>;
}

export interface StructuredLogEntry {
  level: LogLevel;
  message: string;
  timestamp: string;
  correlationId?: string;
  requestId?: string;
  traceId?: string;
  userId?: string;
  tenantId?: string;
  module?: string;
  action?: string;
  durationMs?: number;
  data?: Record<string, unknown>;
}

export interface ILogger {
  debug(message: string, context?: LogContext): void;
  info(message: string, context?: LogContext): void;
  warn(message: string, context?: LogContext): void;
  error(message: string, context?: LogContext): void;
  security(message: string, context?: LogContext): void;
  audit(message: string, context?: LogContext): void;
  child(context: LogContext): ILogger;
}

// ───── ConsoleLogger ─────

export class ConsoleLogger implements ILogger {
  private baseContext: LogContext;

  constructor(baseContext: LogContext = {}) {
    this.baseContext = baseContext;
  }

  private log(level: LogLevel, message: string, context?: LogContext): void {
    const entry: StructuredLogEntry = {
      level,
      message,
      timestamp: new Date().toISOString(),
      ...this.baseContext,
      ...context,
    };

    const prefix = `[${entry.timestamp}] [${level.padEnd(8)}]`;
    const ctx = entry.module ? ` [${entry.module}]` : "";
    const corr = entry.correlationId ? ` corr=${entry.correlationId}` : "";
    const dur = entry.durationMs !== undefined ? ` ${entry.durationMs}ms` : "";

    const formatted = `${prefix}${ctx}${corr}${dur} ${message}`;

    switch (level) {
      case "ERROR":
      case "SECURITY":
        console.error(formatted, entry.data ?? "");
        break;
      case "WARNING":
        console.warn(formatted, entry.data ?? "");
        break;
      case "AUDIT":
        console.info(`🔒 ${formatted}`, entry.data ?? "");
        break;
      case "DEBUG":
        console.debug(formatted, entry.data ?? "");
        break;
      default:
        console.log(formatted, entry.data ?? "");
    }
  }

  debug(message: string, context?: LogContext): void    { this.log("DEBUG",    message, context); }
  info(message: string, context?: LogContext): void     { this.log("INFO",     message, context); }
  warn(message: string, context?: LogContext): void     { this.log("WARNING",  message, context); }
  error(message: string, context?: LogContext): void    { this.log("ERROR",    message, context); }
  security(message: string, context?: LogContext): void { this.log("SECURITY", message, context); }
  audit(message: string, context?: LogContext): void    { this.log("AUDIT",    message, context); }

  child(context: LogContext): ILogger {
    return new ConsoleLogger({ ...this.baseContext, ...context });
  }
}

// ───── NoopLogger ─────

export class NoopLogger implements ILogger {
  debug(): void  {}
  info(): void   {}
  warn(): void   {}
  error(): void  {}
  security(): void {}
  audit(): void  {}
  child(): ILogger { return this; }
}

// ───── Default Singleton ─────

export const defaultLogger: ILogger = new ConsoleLogger({ module: "StoreReady" });
