# Validation Framework Specification

The StoreReady validation framework provides a composable, reusable schema validator for input validation. Rather than modules implementing custom regexes and null checks, all checks are registered as rules and executed through the central `ValidationEngine`.

Refer to the implementation in [validation/rules.ts](file:///c:/Users/vanya/Desktop/SStoreRReady/frontend/lib/core/validation/rules.ts).

---

## 🏗️ Reusable Rules

The framework exposes standard validation checks implementing the `IValidationRule` interface:

| Rule Class | Purpose | Parameters |
|---|---|---|
| `RequiredRule` | Non-null, non-empty validation | None |
| `EmailRule` | Checks standard email format | None |
| `MinLengthRule` / `MaxLengthRule` | String length bounds check | `length: number` |
| `PositiveNumberRule` | Checks number is > 0 | None |
| `NonNegativeRule` | Checks number is ≥ 0 | None |
| `RangeRule` | Numeric interval check | `min: number, max: number` |
| `CurrencyRule` | Validates currency values in INR | `min?: number, max?: number` |
| `UUIDRule` | RFC-4122 UUID v4 match | None |
| `DateRule` / `FutureDateRule` | Validates date formatting and limits | None |
| `EnumRule` | Value must be in predefined array | `allowed: T[]` |
| `RegexRule` | Matches a custom regular expression | `pattern: RegExp, msg: string` |

---

## 🧩 Composite Validation Rules

To combine multiple validations for a single field, use the `CompositeRule` constructor:

```typescript
import { CompositeRule, RequiredRule, EmailRule, MaxLengthRule } from "@/lib/core/validation/rules";

const rule = new CompositeRule(
  new RequiredRule(),
  new EmailRule(),
  new MaxLengthRule(250)
);
```

---

## ⚡ Running the Engine

Configure the `ValidationEngine` using a fluent builder, and execute validations:

```typescript
import { ValidationEngine } from "@/lib/core/validation/validation-engine";
import { RequiredRule, PositiveNumberRule, CompositeRule } from "@/lib/core/validation/rules";

// 1. Configure the engine
const validator = new ValidationEngine()
  .addRule("name", new RequiredRule())
  .addRule("price", new CompositeRule(new RequiredRule(), new PositiveNumberRule()));

// 2. Validate a payload
const result = validator.validate({ name: "", price: -10 });

if (!result.valid) {
  // result.errors contains [{ field: "name", code: "REQUIRED", ... }, ...]
}
```
