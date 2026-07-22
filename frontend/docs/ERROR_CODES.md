# Platform Error Codes Specification

StoreReady uses a centralized register of error codes mapping directly to specific domains. String literals must never be used directly in engine validation or responses. Instead, reference the definitions in [result/error-codes.ts](file:///c:/Users/vanya/Desktop/SStoreRReady/frontend/lib/core/result/error-codes.ts).

---

## 🔒 Reserved Ranges

Each module is allocated a unique 100-number block:

| Range | Module | Description |
|---|---|---|
| `CORE-000` to `CORE-099` | Core Infrastructure | Base engine failures, DI errors, validation rules |
| `AUTH-100` to `AUTH-199` | Authentication | Token expiry, CSRF mismatches, MFA errors |
| `SESS-200` to `SESS-299` | Sessions | Session timeouts, concurrent limit, rotation issues |
| `RBAC-300` to `RBAC-349` | Role Authorization | Permissions check, hierarchy loop, role changes |
| `ABAC-350` to `ABAC-399` | Attribute Policies | Scope limits, finance caps, HR boundaries |
| `CRM-400` to `CRM-499` | Customer Management | Customer segmenting, CRM wallet errors, birthday rules |
| `FIN-500` to `FIN-599` | Finance Ledger | General ledger balancing, accounting period locks |
| `POS-600` to `POS-699` | Point of Sale | Checkout validations, stock exhaustion, terminal errors |
| `INV-700` to `INV-799` | Inventory | Stock movements, adjustments, valuation metrics |
| `RPT-800` to `RPT-899` | Reporting | Analytics generation, export limits |
| `PROC-900` to `PROC-949` | Procurement | Purchase orders, supplier validations |
| `PROMO-950` to `PROMO-979` | Promotions | Coupon expirations, usage limits |
| `ADM-980` to `ADM-999` | Administration | Secrets, configurations, licensing |

---

## 💡 Usage Pattern

```typescript
import { ERROR_CODES } from "@/lib/core/result/error-codes";
import { err } from "@/lib/core/result/result";

if (amount > 100000) {
  return err(
    ERROR_CODES.ABAC_FINANCE_CAP_EXCEEDED, 
    "Finance approvals capped at ₹1,00,000"
  );
}
```
