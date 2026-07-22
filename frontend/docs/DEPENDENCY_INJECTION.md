# Dependency Injection Container Specification

To decouple repositories, engines, loggers, and storage providers for unit testing and future framework ports, StoreReady utilizes a lightweight, Symbol-keyed Dependency Injection container.

Refer to the implementation in [di/container.ts](file:///c:/Users/vanya/Desktop/SStoreRReady/frontend/lib/core/di/container.ts).

---

## 🔑 DI Service Registry

All service identifiers must be registered in the central [di/service-registry.ts](file:///c:/Users/vanya/Desktop/SStoreRReady/frontend/lib/core/di/service-registry.ts) file using Symbols. String registry keys are forbidden.

```typescript
export const TOKENS = {
  Logger:          Symbol("ILogger"),
  CrmRepository:   Symbol("ICrmRepository"),
  CrmEngine:       Symbol("ICrmEngine"),
} as const;
```

---

## 🛠️ Registering Services

Services can be registered as singletons or transient factories at system initialization:

```typescript
import { defaultContainer } from "@/lib/core/di/container";
import { TOKENS } from "@/lib/core/di/service-registry";
import { ConsoleLogger } from "@/lib/core/logging/logger";
import { LocalCrmRepository } from "@/lib/crm/crm-repository";

// 1. Singleton instance (instantiated upfront)
defaultContainer.registerSingleton(TOKENS.Logger, new ConsoleLogger());

// 2. Lazy Factory (instantiated fresh on every resolve)
defaultContainer.register(TOKENS.CrmRepository, () => new LocalCrmRepository());

// 3. Lazy Singleton (instantiated once on first resolve)
defaultContainer.registerLazySingleton(TOKENS.CrmEngine, () => new CrmEngine());
```

---

## 📥 Resolving Dependencies

Use the global `inject()` helper to resolve dependencies in constructors or logic blocks:

```typescript
import { inject } from "@/lib/core/di/inject";
import { TOKENS } from "@/lib/core/di/service-registry";
import { ILogger } from "@/lib/core/logging/logger";

export class CrmEngine {
  private logger = inject<ILogger>(TOKENS.Logger);
  private repo = inject<ICrmRepository>(TOKENS.CrmRepository);
}
```
