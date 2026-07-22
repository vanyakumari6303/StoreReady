# StoreReady Core Architecture Specification

The StoreReady platform core standardizes all shared cross-cutting infrastructure. It functions similarly to the Spring Framework or NestJS provider/injection layer, ensuring that business logic components (CRM, Finance, POS, Inventory, etc.) do not directly depend on global environment primitives like `window.localStorage`, direct time evaluation (`new Date()`), or raw console prints.

---

## 🏛️ Layered Topology

```
┌─────────────────────────────────────────────────────────────────┐
│                      Module Business Logic                      │
│        (CRM, Finance, POS, Inventory, Procurement, etc.)        │
├─────────────────────────────────────────────────────────────────┤
│                     Base Engine & Base Repository               │
│        (BaseEngine, BaseRepository, PagedResult)                │
├─────────────────────────────────────────────────────────────────┤
│                   Common Platform Abstractions                   │
│  IClock  │  IStorageProvider  │  IIdGenerator  │  ILogger  │ DI  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 📂 Core Abstraction Directory Map

All platform standardization files reside under `lib/core/` and are re-exported via [index.ts](file:///c:/Users/vanya/Desktop/SStoreRReady/frontend/lib/core/index.ts).

| Domain | Location | Interface / Base |
|---|---|---|
| **Result Pattern** | [result/result.ts](file:///c:/Users/vanya/Desktop/SStoreRReady/frontend/lib/core/result/result.ts) | `Result<T>` |
| **Error Code Registry** | [result/error-codes.ts](file:///c:/Users/vanya/Desktop/SStoreRReady/frontend/lib/core/result/error-codes.ts) | Numeric ranges |
| **Exceptions** | [result/exceptions.ts](file:///c:/Users/vanya/Desktop/SStoreRReady/frontend/lib/core/result/exceptions.ts) | `DomainException` hierarchy |
| **Validation** | [validation/](file:///c:/Users/vanya/Desktop/SStoreRReady/frontend/lib/core/validation/) | `ValidationEngine`, `IValidationRule` |
| **Storage Abstraction** | [storage/](file:///c:/Users/vanya/Desktop/SStoreRReady/frontend/lib/core/storage/) | `IStorageProvider` |
| **Dependency Injection** | [di/](file:///c:/Users/vanya/Desktop/SStoreRReady/frontend/lib/core/di/) | `ServiceContainer`, `TOKENS` |
| **Logger** | [logging/logger.ts](file:///c:/Users/vanya/Desktop/SStoreRReady/frontend/lib/core/logging/logger.ts) | `ILogger` |
| **ID Generator** | [ids/id-generator.ts](file:///c:/Users/vanya/Desktop/SStoreRReady/frontend/lib/core/ids/id-generator.ts) | `IIdGenerator` |
| **Clock Abstraction** | [time/clock.ts](file:///c:/Users/vanya/Desktop/SStoreRReady/frontend/lib/core/time/clock.ts) | `IClock` |
| **Pagination** | [pagination/pagination.ts](file:///c:/Users/vanya/Desktop/SStoreRReady/frontend/lib/core/pagination/pagination.ts) | `PagedResult<T>` |
| **Base Repository** | [repository/base-repository.ts](file:///c:/Users/vanya/Desktop/SStoreRReady/frontend/lib/core/repository/base-repository.ts) | `BaseRepository<T>` |
| **Base Engine** | [engine/base-engine.ts](file:///c:/Users/vanya/Desktop/SStoreRReady/frontend/lib/core/engine/base-engine.ts) | `BaseEngine` |
| **Configuration** | [config/](file:///c:/Users/vanya/Desktop/SStoreRReady/frontend/lib/core/config/) | `IConfigProvider`, `ConfigRegistry` |
| **Benchmarks** | [benchmark/](file:///c:/Users/vanya/Desktop/SStoreRReady/frontend/lib/core/benchmark/) | `BenchmarkSuite` |

---

## 🏗️ Architecture Design Decisions (ADD)

1. **Storage Isolation:** Repositories depend on `IStorageProvider`, not raw global stores. Overriding storage logic (e.g. to REST API, GraphQL, SQLite, PostgreSQL) now requires changing only one file.
2. **Deterministic Time:** Using `Clock.now()` allows fixed testing dates during simulation.
3. **Symbol Injection:** To prevent naming conflicts during runtime assembly, all DI container bindings are keyed strictly on JavaScript `Symbols`.
4. **Validation Composites:** Multiple constraints can be nested inside `CompositeRule` to reduce configuration boilerplate.
5. **No exceptions thrown from Engines:** All engine entries convert exceptions into structured `Result<T>` envelopes.
