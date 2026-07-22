# Base Engine Specification

The `BaseEngine` abstraction standardizes execution wrappers, transaction timing, diagnostic logging, audit hook emissions, input validations, and error boundaries for all StoreReady engines.

Refer to the implementation in [engine/base-engine.ts](file:///c:/Users/vanya/Desktop/SStoreRReady/frontend/lib/core/engine/base-engine.ts).

---

## ⚡ Execution Pipeline

Calling `this.execute()` in a subclass engine automatically triggers the following pipeline:

```
Method Invocation
  ↓
Generate correlationId
  ↓
Capture start time (IClock.timestamp())
  ↓
Log operation start (DEBUG)
  ↓
Run internal block
  ↓
Check validations (if validate() called)
  ↓
Log operation success + durationMs (INFO)
  ↓
Emit operational audit log (AUDIT)
  ↓
Return Result<T> envelope
```

---

## 🛠️ Implementing a Subclass Engine

Extend `BaseEngine` to inherit all framework safety harnesses:

```typescript
import { BaseEngine } from "@/lib/core/engine/base-engine";
import { Result } from "@/lib/core/result/result";

export class CrmEngine extends BaseEngine {
  public async getCustomerProfile(
    tenantId: string, 
    customerId: string
  ): Promise<Result<CustomerProfile>> {
    // The execute wrapper converts throws/failures into Result envelopes
    return this.execute("getCustomerProfile", async () => {
      const profile = await this.repository.findById(tenantId, customerId);
      if (!profile) {
        throw new DomainException("CRM-400", "Profile not found.");
      }
      return profile;
    });
  }
}
```
