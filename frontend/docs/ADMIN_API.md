# Administration & RBAC Platform Governance API

The following API signatures are supported by the `AdminEngine` module.

---

## 🏛️ Interfaces

### 1. `IAdminEngine`
```typescript
export interface IAdminEngine {
  /**
   * Resolves whether user role grants specific access scope.
   */
  can(
    tenantId: string,
    userId: string,
    module: string,
    action: string
  ): Promise<boolean>;

  /**
   * Enforces permissions check, throws error if unauthorized.
   */
  authorize(
    tenantId: string,
    userId: string,
    module: string,
    action: string
  ): Promise<void>;

  /**
   * Administration execution action pipeline with automatic audit trails.
   */
  executeAction<T>(
    tenantId: string,
    sessionId: string,
    actionName: string,
    operation: () => Promise<T>
  ): Promise<AdminActionResult<T>>;

  /**
   * Read-only simulation execution path with zero cache writes or persistence.
   */
  simulateAdminOperation<T>(
    tenantId: string,
    actionName: string,
    operation: () => Promise<T>
  ): Promise<AdminActionResult<T>>;
}
```

### 2. `IAdminRepository`
```typescript
export interface IAdminRepository {
  getUsers(tenantId: string): Promise<User[]>;
  saveUser(tenantId: string, user: User): Promise<User>;
  getRoles(tenantId: string): Promise<Role[]>;
  saveRole(tenantId: string, role: Role): Promise<Role>;
  deleteRole(tenantId: string, roleId: string): Promise<void>;
  getSessions(tenantId: string): Promise<UserSession[]>;
  saveSession(tenantId: string, session: UserSession): Promise<UserSession>;
  getApiKeys(tenantId: string): Promise<ApiKey[]>;
  saveApiKey(tenantId: string, key: ApiKey): Promise<ApiKey>;
  getAuditLogs(tenantId: string): Promise<AuditRecord[]>;
  saveAuditLog(tenantId: string, record: AuditRecord): Promise<AuditRecord>;
  subscribe(callback: () => void): () => void;
}
```

---

## ⚙️ Core Models

### 1. `User`
Representing a platform user associated with a tenant and role.
```typescript
export interface User {
  id: string;
  tenantId: string;
  name: string;
  email: string;
  roleId: string;
  active: boolean;
  stores: string[];
  createdAt: string;
}
```

### 2. `Role`
Representing a permission group.
```typescript
export interface Role {
  id: string;
  tenantId: string;
  name: string;
  permissions: string[]; // List of permission codes (e.g. 'pos:write')
  systemRole: boolean;
}
```

### 3. `UserSession`
An active login session.
```typescript
export interface UserSession {
  id: string;
  userId: string;
  loginAt: string;
  logoutAt?: string;
  device: string;
  browser: string;
  ipAddress: string;
  active: boolean;
}
```

### 4. `AuditRecord`
Structured administrative event log.
```typescript
export type AdminSeverity = "INFO" | "WARNING" | "SECURITY" | "CRITICAL";

export interface AuditRecord {
  id: string;
  userId: string;
  tenantId: string;
  storeId?: string;
  module: string;
  action: string;
  timestamp: string;
  severity: AdminSeverity;
  correlationId: string;
  requestId: string;
}
```
