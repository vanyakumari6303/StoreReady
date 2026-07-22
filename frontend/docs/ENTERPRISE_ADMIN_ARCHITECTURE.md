# StoreReady — Enterprise Administration Platform v1.0
## Architecture Reference

This document describes the complete architecture of the Phase 15 production upgrade to the Administration module.

---

## 🏗️ Layered Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                      Presentation Layer                              │
│   SecurityDashboard.tsx  │  OperationalDashboard.tsx  │  Admin Pages  │
├─────────────────────────────────────────────────────────────────────┤
│                       Application Layer                              │
│   AuthorizationEngine   │  ApprovalWorkflowEngine  │  ConfigManager   │
├─────────────────────────────────────────────────────────────────────┤
│                        Domain Layer                                  │
│   RbacEngine  │  AbacEngine  │  AuditChainEngine  │  LicenseManager  │
├─────────────────────────────────────────────────────────────────────┤
│                     Infrastructure Layer                             │
│   ICacheProvider  │  EventBus  │  SecretManager  │  RateLimiter     │
├─────────────────────────────────────────────────────────────────────┤
│                       Security Layer                                 │
│   jwt.ts  │  sessions.ts  │  mfa.ts  │  csrf.ts  │  fingerprint.ts  │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 📂 Module Map

| Path | Purpose |
|------|---------|
| `lib/core/cache/` | `ICacheProvider`, `MemoryCacheProvider`, key namespaces |
| `lib/core/result.ts` | `Result<T>` envelope + `ERROR_CODES` |
| `lib/core/context.ts` | `RequestContext` standard boundary |
| `lib/core/events/` | `DomainEvent`, `EventBus` pub-sub |
| `lib/security/` | JWT, Sessions, MFA, CSRF, Fingerprint, Password hashers |
| `lib/admin/engine/rbac-engine.ts` | Role hierarchy + wildcard + deny permissions |
| `lib/admin/engine/abac-engine.ts` | Attribute-based policy evaluation |
| `lib/admin/engine/authorization-engine.ts` | RBAC → ABAC unified pipeline |
| `lib/admin/engine/audit-chain.ts` | Tamper-evident SHA-256 linked audit blocks |
| `lib/admin/engine/telemetry.ts` | P95 latency, error rate, cache efficiency |
| `lib/admin/engine/health.ts` | Per-subsystem health check reports |
| `lib/admin/engine/rate-limiter.ts` | Sliding window per-scope rate limiting |
| `lib/admin/security/risk-score.ts` | Threat level scoring (0–100) |
| `lib/admin/security/incidents.ts` | Incident state machine lifecycle |
| `lib/admin/secret-manager.ts` | SHA-256 hashed enterprise secret vault |
| `lib/admin/configuration/` | 4-level config precedence + versioned rollback |
| `lib/admin/workflows/` | Sequential/parallel approval chains |
| `lib/admin/licensing/` | Plan tiers, usage limits, entitlements |

---

## 🔐 Phase 15.1 — Security Foundation

### JWT Token Lifecycle
- `generateToken(payload, secret)` — Base64Url header + payload + HMAC-SHA256 signature
- `verifyToken(token, secret)` — Validates structure, signature, expiry, and `tokenVersion: 1`
- No real JWT library — pure JS SHA-256 for test portability

### Refresh Token Rotation (RTR)
- Each rotation issues a new token and marks old token revoked
- **Replay detection**: Using a revoked token revokes the entire user session chain

### Session Governance
- Absolute timeout: 8 hours from creation
- Idle timeout: 15 minutes from last activity
- Device fingerprint mismatch: session revoked

### Password Hashers (Pluggable)
- `BcryptHasher` ($2b$12$... format)
- `Argon2Hasher` ($argon2id$... format)
- `Pbkdf2Hasher` ($pbkdf2-sha256$... format)

---

## 🛡️ Phase 15.2 — Authorization Engine

### RBAC Pipeline
```
RequestContext (tenantId, userId, roleId)
  → Traverse role hierarchy (parent roles)
  → Collect permissions from all roles
  → Apply deny overrides (!module:action)
  → Cache result for 5 minutes
```

### ABAC Policy Evaluation
Built-in enterprise policies:
| Policy | Description |
|--------|-------------|
| `finance_approval_cap` | Finance approvals blocked above ₹1,00,000 |
| `store_scope_isolation` | Users restricted to assigned stores only |
| `hr_finance_isolation` | HR roles cannot access Finance module |
| `cash_refund_cap` | POS refunds above ₹5,000 require manager approval |

### Authorization Decision Pipeline
```
RBAC Check (role hierarchy + wildcards)
  ↓ GRANTED
ABAC Check (contextual attribute policies)
  ↓ GRANTED
Final Decision: ALLOW
```

---

## 🔒 Phase 15.3 — Security Platform

### Secret Manager
- SHA-256 hashed storage (plaintext never persisted)
- Supports: `database`, `smtp`, `payment`, `jwt`, `oauth`, `webhook`, `api_key`
- Operations: store, verify, list (without hash), rotate, revoke

### Rate Limiter
- Sliding window algorithm
- Scopes: `user`, `tenant`, `api`, `ip`
- Configurable burst allowance per rule

### Risk Score Engine
| Signal | Max Weight |
|--------|-----------|
| Failed logins | 40 pts |
| Suspicious logins | 24 pts |
| Multiple IPs | 20 pts |
| MFA failures | 12 pts |
| Blocked API calls | 6 pts |
| Unusual hour | 8 pts |

### Incident Lifecycle
```
OPEN → ASSIGNED → INVESTIGATING → RESOLVED → CLOSED
```

---

## 📋 Phase 15.4 — Governance

### Tamper-Evident Audit Chain
- Each audit record links to `previousHash` via SHA-256
- Chain verification: `verifyChain(tenantId)` returns `{ valid, firstBrokenIndex }`
- Blocks contain: `blockIndex`, `currentHash`, `previousHash`, timing, device

### Configuration Precedence
```
System setting
  ↓ overridden by Tenant setting
  ↓ overridden by Store setting
  ↓ overridden by User setting
```

### Domain Event Bus
- Type-safe pub-sub with `subscribe`, `publish`, `subscribeAll`
- 24 domain event types covering auth, RBAC, audit, config, security

---

## ⚙️ Phase 15.5 — Platform Operations

### License Plans
| Plan | Users | Stores | API Calls/Day |
|------|-------|--------|---------------|
| Trial | 5 | 1 | 500 |
| Starter | 25 | 3 | 5,000 |
| Professional | 100 | 10 | 50,000 |
| Enterprise | Unlimited | Unlimited | Unlimited |

### Approval Workflows
Pre-configured workflows:
- `DISCOUNT_APPROVAL`: Sequential (Store Manager → Regional Manager), 24h timeout
- `JOURNAL_APPROVAL`: Sequential (Finance Manager → CFO), 12h timeout
- `EXPENSE_APPROVAL`: Parallel (Finance Manager + Department Head), 8h timeout

### Health Monitor
Checks: Storage, Memory Cache, Session Engine, Audit Chain, Feature Flags, Event Bus

### Telemetry
- Total requests, errors, auth failures
- Average and P95 latency
- Cache hit ratio
- Error rate (0–1 ratio)
