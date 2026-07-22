# Administration Module — Architecture Document

## Module Overview

The Administration module (Milestone 15) provides centralized platform governance for StoreReady including RBAC, audit logging, session management, API key provisioning, feature flags, password policies, and multi-tenant store branch management.

## Architecture Layers

```
┌─────────────────────────────────────────────────┐
│              React UI Components                │
│  (Presentation Only — Zero Business Logic)      │
├─────────────────────────────────────────────────┤
│              App Route Pages                    │
│  admin/ users/ roles/ sessions/ audit/          │
│  api-keys/ feature-flags/ security/ stores/     │
│  tenants/ analytics/                            │
├─────────────────────────────────────────────────┤
│              Admin Engine (Coordinator)          │
│  createAdminEngine() → ICrmEngine-style          │
│  Orchestrates all sub-engines                   │
├─────────────────────────────────────────────────┤
│              Sub-Engines (Strategy)              │
│  permissions/ roles/ users/ sessions/           │
│  api-keys/ audit/ config/ events/ features/     │
│  helpers/ password-policy/ stores/ tenants/     │
│  validators/ benchmark/                         │
├─────────────────────────────────────────────────┤
│              Repository Layer                   │
│  LocalAdminRepository (Promise-based)           │
├─────────────────────────────────────────────────┤
│              Storage Layer                      │
│  Versioned localStorage envelopes               │
│  AdminStorageCoordinator                        │
├─────────────────────────────────────────────────┤
│              Adapters Layer                      │
│  auth/ audit/ reporting/ crm/ finance/          │
│  inventory/ procurement/ pos/ notification/     │
└─────────────────────────────────────────────────┘
```

## Key Design Decisions

### 1. RBAC via Permission Strings
Permissions follow `module:action` format (e.g., `pos:read`, `admin:write`). The `AdminEngine.can()` method checks role → permissions → grant/deny without any switch statements.

### 2. Strategy/Registry Pattern
All sub-engines register as discrete strategy implementations. No switch/case blocks — each behavior is encapsulated in its own engine file under `lib/admin/engine/`.

### 3. Dependency Injection
`createAdminEngine()` accepts `{ repository }` via constructor injection. React components never instantiate implementations directly.

### 4. Multi-Tenant Isolation
Every repository method requires `tenantId` as the first parameter. Data is namespaced per tenant in storage envelopes.

### 5. Audit Pipeline
Every administrative action triggers automatic `AuditRecord` generation via the `executeAction()` pipeline. Records include severity levels: `INFO`, `WARNING`, `SECURITY`, `CRITICAL`.

### 6. Feature Flags
Platform capabilities can be toggled dynamically without code deployment. Flags are stored per-tenant and checked before feature access.

## File Manifest

### Business Logic (`lib/admin/`)
| File | Purpose |
|------|---------|
| `types.ts` | Core interfaces: User, Role, Permission, Session, ApiKey, AuditRecord, FeatureFlag, PasswordPolicy |
| `storage.ts` | Versioned localStorage coordinator with migration support |
| `admin-repository.ts` | Promise-based repository with default seed data |
| `admin-engine.ts` | Core RBAC coordinator and audit pipeline |

### Sub-Engines (`lib/admin/engine/`)
| File | Purpose |
|------|---------|
| `permissions.ts` | Permission check logic and grant/deny resolution |
| `roles.ts` | Role CRUD and hierarchy management |
| `users.ts` | User account lifecycle management |
| `sessions.ts` | Login session tracking and termination |
| `api-keys.ts` | API credential provisioning and rotation |
| `audit.ts` | Audit record generation and querying |
| `config.ts` | Platform configuration management |
| `constants.ts` | Module-level constants |
| `events.ts` | Event emission system |
| `features.ts` | Feature flag evaluation |
| `helpers.ts` | Utility functions (ID generation, etc.) |
| `password-policy.ts` | Password strength validation |
| `stores.ts` | Store branch management |
| `tenants.ts` | Tenant organization management |
| `validators.ts` | Input validation utilities |
| `benchmark.ts` | RBAC performance benchmark suite |

### Adapters (`lib/admin/adapters/`)
| File | Purpose |
|------|---------|
| `auth-adapter.ts` | Authentication system integration |
| `audit-adapter.ts` | Cross-module audit trail aggregation |
| `reporting-adapter.ts` | BI reporting data feed |
| `crm-adapter.ts` | CRM customer data bridge |
| `finance-adapter.ts` | Finance ledger integration |
| `inventory-adapter.ts` | Inventory system bridge |
| `procurement-adapter.ts` | Procurement module bridge |
| `pos-adapter.ts` | POS terminal integration |
| `notification-adapter.ts` | System notification dispatch |

### UI Components (`components/admin/`)
| File | Purpose |
|------|---------|
| `UsersTable.tsx` | User account listing with status toggles |
| `UserForm.tsx` | New user creation form |
| `RolesTable.tsx` | RBAC role listing |
| `PermissionsMatrix.tsx` | Module×action permission grid |
| `SessionTable.tsx` | Active session monitor with terminate |
| `AuditLogTable.tsx` | Severity-coded audit trail viewer |
| `FeatureFlagsPanel.tsx` | Toggle switches for feature registry |
| `PasswordPolicyCard.tsx` | Password strength configuration |
| `ApiKeysTable.tsx` | Masked API credentials with revocation |
| `StoreAssignments.tsx` | User-to-store mapping |
| `TenantCard.tsx` | Tenant organization profile widget |
| `AdminAnalytics.tsx` | RBAC benchmark runner and results |

### Route Pages (`app/(dashboard)/admin/`)
| Route | Page |
|-------|------|
| `/admin` | Dashboard control center |
| `/admin/users` | User management |
| `/admin/roles` | Roles & permissions matrix |
| `/admin/sessions` | Active session monitoring |
| `/admin/audit` | Audit trail with severity filters |
| `/admin/api-keys` | API credential management |
| `/admin/feature-flags` | Feature toggle registry |
| `/admin/security` | Password policy configuration |
| `/admin/stores` | Store branch management |
| `/admin/tenants` | Tenant organization admin |
| `/admin/analytics` | Performance diagnostics |

## Dependency Graph

```
AdminEngine
├── LocalAdminRepository
│   └── AdminStorageCoordinator
│       └── STORAGE_KEYS (versioned)
├── PermissionsEngine
├── RolesEngine
├── UsersEngine
├── SessionsEngine
├── ApiKeysEngine
├── AuditEngine
├── FeaturesEngine
├── PasswordPolicyEngine
├── StoresEngine
├── TenantsEngine
└── Adapters (outbound only)
    ├── AuthAdapter
    ├── AuditAdapter
    ├── ReportingAdapter
    └── ... (8 more)
```

No circular dependencies. The graph is a strict DAG.
