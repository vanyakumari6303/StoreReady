# Structured Logger Specification

All modules must log metrics, warnings, and events using the structured `ILogger` abstraction. Direct usage of `console.log()` or `console.error()` is forbidden.

Refer to the implementation in [logging/logger.ts](file:///c:/Users/vanya/Desktop/SStoreRReady/frontend/lib/core/logging/logger.ts).

---

## 🔒 Log Levels

The logger supports 6 log levels corresponding to operational priority:

1. **`DEBUG`**: Diagnostic information useful during development.
2. **`INFO`**: Standard operational milestones (e.g. session created, journal posted).
3. **`WARNING`**: Non-blocking deviations (failed login, validation error).
4. **`ERROR`**: Blocking system failures or uncaught exceptions.
5. **`SECURITY`**: Critical identity threats (IP spoofing, fingerprint mismatch, RTR violations).
6. **`AUDIT`**: Tamper-evident ledger logs of administrative actions.

---

## ⚡ Logging Contexts

Logs are printed as canonical JSON blocks, allowing aggregators (Datadog, Elastic, CloudWatch) to easily parse metrics.

```typescript
import { inject } from "@/lib/core/di/inject";
import { TOKENS } from "@/lib/core/di/service-registry";
import { ILogger } from "@/lib/core/logging/logger";

const logger = inject<ILogger>(TOKENS.Logger);

logger.info("New transaction created", {
  correlationId: "corr_01",
  userId: "usr_alice",
  tenantId: "tenant_01",
  data: { transactionId: "txn_001", amount: 500 }
});
```

---

## 👪 Child Loggers

You can create context-scoped loggers that auto-apply metadata keys (like `module` or `tenantId`) to every statement:

```typescript
const financeLogger = logger.child({ module: "Finance" });

// Will automatically include { module: "Finance" } in log entry metadata
financeLogger.warn("Negative ledger balance warning");
```
