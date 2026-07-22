# StoreReady — Enterprise Administration API Reference

All engine methods return `Result<T>` envelopes unless noted.

---

## Authorization Engine

### `AuthorizationEngine.authorize(context, request)`

Full RBAC → ABAC pipeline returning `AuthorizationDecision`.

```typescript
const engine = new AuthorizationEngine(repository, cache);

const decision = await engine.authorize(
  {
    tenantId: "tenant_01",
    userId: "usr_alice",
    roleId: "role_finance_manager",
    storeId: "store_01",
    sessionId: "sess_abc",
    permissions: [],
    correlationId: "corr_001",
    locale: "en-IN",
    timezone: "Asia/Kolkata",
  },
  {
    module: "finance",
    action: "approve",
    resource: { value: 50000, storeId: "store_01" },
  }
);

// decision.granted === true (50,000 < 1,00,000 cap)
// decision.roleChain === ["Finance Manager"]
// decision.effectivePermissions === ["finance:*", "reports:read"]
```

### `AuthorizationEngine.can(context, request)`

Boolean shorthand. Returns `true` only if both RBAC and ABAC grant access.

---

## RBAC Engine

### `RbacEngine.resolvePermissions(context, roles)`

Returns effective permissions after traversing role hierarchy.

```typescript
const result = await rbac.resolvePermissions(context, allRoles);
// result.data.effectivePermissions → ["finance:*", "reports:read"]
// result.data.roleChain → ["Finance Manager", "Employee"]
```

### Wildcard Permission Format
| Permission | Meaning |
|------------|---------|
| `*:*` | All modules, all actions |
| `finance:*` | All finance actions |
| `finance:read` | Finance read only |
| `!finance:delete` | Explicit deny finance delete |

---

## ABAC Engine

### `AbacEngine.evaluate(ctx)`

Evaluates all registered attribute policies.

```typescript
const result = await abac.evaluate({
  requestContext: context,
  resource: { module: "finance", value: 150000 },
  action: "approve",
});
// result.success === false
// result.message === "Finance approval blocked: amount ₹1,50,000 exceeds ₹1,00,000 limit."
```

### `AbacEngine.registerPolicy(policy)`

Register a custom `IAbacPolicy`:

```typescript
class RegionScopePolicy implements IAbacPolicy {
  name = "region_scope";
  evaluate(ctx: AbacContext): AbacPolicyResult {
    if (ctx.requestContext.roleId !== "role_regional_manager") return { granted: true };
    if (ctx.resource?.regionId !== ctx.requestContext.storeId) {
      return { granted: false, policyName: this.name, reason: "Region scope violation." };
    }
    return { granted: true };
  }
}

abac.registerPolicy(new RegionScopePolicy());
```

---

## Secret Manager

### `SecretManager.storeSecret(tenantId, name, type, plaintext, description?)`

Stores a hashed secret. Returns secret ID (plaintext never returned).

```typescript
const id = await secretManager.storeSecret(
  "tenant_01", "payment_gateway_key", "payment", "sk_live_abc123"
);
// Returns: "sec_LKJH123_ABCD"
// Plaintext "sk_live_abc123" is NEVER stored
```

### `SecretManager.verifySecret(tenantId, secretId, candidatePlaintext)`

Returns `true` if hash matches.

### `SecretManager.listSecrets(tenantId)`

Returns array without `hashedValue` field — safe for UI display.

### `SecretManager.rotateSecret(tenantId, secretId, newPlaintext)`

Rotates a secret without exposing old value.

---

## Rate Limiter

### `SlidingWindowRateLimiter.check(rule)`

```typescript
const result = await rateLimiter.check({
  scope: "user",
  key: "usr_alice",
  maxRequests: 100,
  windowSeconds: 60,
  burstAllowance: 10,
});
// result.allowed === true
// result.remaining === 109
// result.resetAt === <unix ms>
```

### `SlidingWindowRateLimiter.reset(scope, key)`

Clears the sliding window for a specific scope key.

---

## Audit Chain Engine

### `AuditChainEngine.appendBlock(tenantId, record, extras?)`

Appends a tamper-evident block linked to the previous block's SHA-256 hash.

### `AuditChainEngine.verifyChain(tenantId)`

```typescript
const { valid, firstBrokenIndex } = await auditChain.verifyChain("tenant_01");
// valid === true if all block hashes are intact
```

---

## Approval Workflow Engine

### `ApprovalWorkflowEngine.startWorkflow(tenantId, requesterId, type, resourceId, description)`

```typescript
const wf = await workflowEngine.startWorkflow(
  "tenant_01", "usr_store_manager",
  "DISCOUNT_APPROVAL",
  "disc_summer_2026",
  "30% discount for summer clearance"
);
// wf.steps → [{ roleId: "role_store_manager" }, { roleId: "role_regional_manager" }]
// wf.status === "pending"
```

### `ApprovalWorkflowEngine.decide(tenantId, workflowId, stepId, approverId, decision, comment?)`

Advances the approval chain step.

### `ApprovalWorkflowEngine.delegate(tenantId, workflowId, stepId, delegatedTo)`

Delegates approval responsibility to another user.

---

## License Manager

### `LicenseManager.issueLicense(tenantId, plan, expiresAt)`

Issues a plan license with pre-configured limits.

### `LicenseManager.checkLimit(tenantId, resource, currentValue)`

```typescript
const { allowed, limit } = await licenseManager.checkLimit("tenant_01", "maxUsers", 24);
// allowed === true (trial plan allows 5 users → would be false if currentValue >= 5)
```

---

## Configuration Manager

### `ConfigManager.set(key, value, scope, scopeId, updatedBy, description?)`

Creates or updates a configuration with automatic history archival.

### `ConfigManager.resolve(key, context, defaultValue?)`

Resolves with full precedence: System → Tenant → Store → User.

```typescript
const theme = await configManager.resolve("ui.theme", {
  tenantId: "tenant_01",
  storeId: "store_north",
  userId: "usr_alice",
}, "light");
```

### `ConfigManager.rollback(key, scope, scopeId, historyId)`

Restores a previous configuration value from history.
