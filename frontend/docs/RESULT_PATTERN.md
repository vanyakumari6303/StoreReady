# Result Pattern Specification

To prevent application crashes and trace performance profiles across module boundaries, StoreReady enforces the **Result Pattern** instead of throwing runtime exceptions.

Refer to the implementation in [result/result.ts](file:///c:/Users/vanya/Desktop/SStoreRReady/frontend/lib/core/result/result.ts).

---

## 📋 The Result Envelope

Every engine method must return a `Result<T>` structure:

```typescript
export interface Result<T = unknown> {
  success: boolean;
  data?: T;
  error?: PlatformError;
  correlationId?: string;
  durationMs?: number;
  metadata?: Record<string, unknown>;
}
```

- **`success`**: Indicates whether the operation succeeded.
- **`data`**: populated only if `success === true`.
- **`error`**: populated only if `success === false`. Contains structured domain error codes.
- **`correlationId`**: Unique identifier generated at the engine boundary to tie audits, log entries, and workflow traces together.
- **`durationMs`**: Time taken to execute the underlying operation in milliseconds.
- **`metadata`**: Open bag for paging, pagination metrics, warn flags, cache status, or retry counts.

---

## 🚀 Factory Handlers

Use these helper functions to instantiate results:

### Success Case: `ok()`
```typescript
import { ok } from "@/lib/core/result/result";

return ok(customerProfile, {
  correlationId: "corr_01",
  durationMs: 4.2
});
```

### Failure Case: `err()`
```typescript
import { err } from "@/lib/core/result/result";

return err("CRM-400", "Customer profile was not found", {
  field: "customerId"
});
```

---

## 🔄 Result Combinators

Use functional helpers to map or chain result values without writing boilerplate condition blocks:

```typescript
import { mapResult, chainResult } from "@/lib/core/result/result";

// 1. Map Result
const nameResult = mapResult(profileResult, (p) => p.name);

// 2. Chain operations
const updateResult = chainResult(profileResult, (p) => repository.save(p));
```
