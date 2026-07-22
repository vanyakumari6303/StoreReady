# StoreReady Platform Conventions Handbook

Coding standard reference guide for engineers implementing or modifying components.

---

## 📂 File & Folder Conventions

- Keep files flat and granular under `lib/core/`.
- File naming: use kebab-case for directories and filenames, e.g., `id-generator.ts`, `base-repository.ts`.
- Barrel exports: Every folder must contain an `index.ts` re-exporting its public API surface.

---

## 🏢 Interface & Class Naming

- Prefix interface contracts with `I`, e.g., `ILogger`, `IClock`, `IStorageProvider`.
- Base classes: Suffix or prefix base classes explicitly, e.g., `BaseEngine`, `BaseRepository`.
- Registry bindings: Suffix namespaces to register tokens explicitly, e.g., `TOKENS.CrmEngine`.

---

## 🔄 Result & Exceptions Rule

- Business logic layers must **never** leak raw JavaScript exceptions outside their module boundary.
- Always catch local execution blocks and return a structured `Result<T>` envelope using the standard `ok()` and `err()` helpers.
- Use `DomainException` or `ValidationException` subclasses inside operational execution blocks. They will be caught at the engine boundary by the `BaseEngine.execute()` wrapper.

---

## 🧩 Validation Pattern

- Avoid inline checks and regex strings.
- Add validations by configuring `ValidationEngine` mappings inside your engine.
- Chain multiple validation rules inside `CompositeRule` wrappers:

```typescript
const validator = new ValidationEngine()
  .addRule("email", new CompositeRule(new RequiredRule(), new EmailRule()));
```

---

## 🔒 Dependency Resolution

- Always register dependencies with the global `defaultContainer` during startup.
- Resolve dependencies via the `inject()` shortcut:

```typescript
import { inject, TOKENS } from "@/lib/core";

export class ReportingEngine extends BaseEngine {
  private repo = inject<IReportingRepository>(TOKENS.ReportingRepository);
}
```

---

## ⏱️ Logging Rules

- Direct usage of `console.log` is strictly forbidden.
- Always use the structured logger. Pass `correlationId` and other context fields inside the payload argument:

```typescript
this.logger.info("Configuration updated successfully", {
  correlationId: context.correlationId,
  data: { key, value }
});
```
