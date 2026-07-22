# Guide to Extending the Administration Module

This guide details how to extend the platform's administration, RBAC, feature flags, and governance parameters.

---

## 🛡️ Adding a New Module or Action Permission

To introduce a new permission scope (e.g. `marketing:read` or `marketing:write`):

1. **Register Module Code (Optional)**
   Verify/update module identifiers inside the static permissions check array:
   ```typescript
   // docs/ADMIN_SEQUENCE.md / app/(dashboard)/admin/roles/page.tsx
   const permissions = [
     ...
     "marketing:read",
     "marketing:write",
     "marketing:delete"
   ];
   ```

2. **Add Check Inside React Component or Middleware**
   Call `can()` or `authorize()` from `AdminEngine` before permitting access to views:
   ```typescript
   import { defaultAdminEngine } from "@/lib/admin/admin-engine";

   async function handleMarketingAction() {
     const isAuthorized = await defaultAdminEngine.can(tenantId, userId, "marketing", "write");
     if (!isAuthorized) {
       // Show permission warning/denied UI
       return;
     }
     // Process action...
   }
   ```

---

## 🚩 Registering a New Feature Flag

1. **Append Default Configuration**
   Add features and defaults inside `lib/admin/engine/features.ts`:
   ```typescript
   export const DEFAULT_FLAGS = [
     ...
     { key: "MARKETING_MODULE", enabled: false, description: "Enables marketing discounts campaigns automation tools." }
   ];
   ```

2. **Render Toggle Switch UI**
   The registry automatically loads flags. To conditionalize page loads:
   ```typescript
   import { adminFeatureFlags } from "@/lib/admin/engine/features";

   if (!adminFeatureFlags.get("MARKETING_MODULE")) {
     return <FeatureFlagLockedView />;
   }
   ```

---

## 🔒 Adding a New Security Envelope Type

To extend the platform settings with a new compliance parameter (e.g., Session Lockout Inactivity):

1. **Update interface under `lib/admin/types.ts`**:
   ```typescript
   export interface PasswordPolicy {
     ...
     sessionTimeoutMinutes: number;
   }
   ```

2. **Update default values in `app/(dashboard)/admin/security/page.tsx`**:
   ```typescript
   const DEFAULT_POLICY: PasswordPolicy = {
     ...
     sessionTimeoutMinutes: 30
   };
   ```

3. **Incorporate validation checks inside `lib/admin/engine/password-policy.ts`** or related sub-engines.
