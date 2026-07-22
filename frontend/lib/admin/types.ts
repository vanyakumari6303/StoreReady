// ─────────────────────────────────────────────────────────────
// StoreReady Milestone 15 — Administration Types
// Centralized Platform Governance types definitions
// ─────────────────────────────────────────────────────────────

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

export interface Role {
  id: string;
  tenantId: string;
  name: string;
  permissions: string[]; // List of permission codes
  systemRole: boolean;
}

export interface Permission {
  id: string;
  module: string;
  action: "read" | "create" | "update" | "delete" | "approve" | "export" | "admin";
}

export interface Store {
  id: string;
  tenantId: string;
  name: string;
  address: string;
  managerId: string;
  active: boolean;
}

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

export interface ApiKey {
  id: string;
  tenantId: string;
  name: string;
  key: string;
  scopes: string[];
  expiresAt?: string;
  active: boolean;
  lastUsed?: string;
  createdBy: string;
  usageCount: number;
  allowedIPs: string[];
}

export interface FeatureFlag {
  key: string;
  enabled: boolean;
  description: string;
}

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

export interface PasswordPolicy {
  minLength: number;
  requireUppercase: boolean;
  requireLowercase: boolean;
  requireNumeric: boolean;
  requireSpecial: boolean;
  lockoutThreshold: number;
}

// ───── Future Envelopes (Types Only) ─────

export interface MfaPolicy {
  mfaEnabled: boolean;
  factors: ("totp" | "sms" | "email")[];
}

export interface DeviceTrust {
  trustedDeviceIds: string[];
  requireIntune: boolean;
}

export interface WebhookSubscription {
  id: string;
  eventPattern: string;
  targetUrl: string;
}

/** @deprecated Use SecurityIncident from lib/admin/security/incidents.ts for full incident objects */
export interface SecurityIncidentStub {
  id: string;
  severity: "high" | "medium" | "low";
  threatType: string;
}

export interface BackupPolicy {
  scheduleCron: string;
  retentionDays: number;
}

export interface CompliancePolicy {
  gdprForced: boolean;
  soc2Audits: boolean;
}

export interface OAuthClient {
  clientId: string;
  clientSecret: string;
}

export interface SsoProvider {
  providerName: "okta" | "azure_ad" | "ping";
  samlMetadataUrl: string;
}

export interface ScimProvisioning {
  scimEndpoint: string;
  token: string;
}

export interface IpAllowList {
  ranges: string[];
}

// ───── Event Catalog types ─────

export type AdminEventType =
  | "USER_CREATED"
  | "USER_UPDATED"
  | "USER_DISABLED"
  | "ROLE_CREATED"
  | "ROLE_UPDATED"
  | "ROLE_DELETED"
  | "SESSION_CREATED"
  | "SESSION_EXPIRED"
  | "PASSWORD_CHANGED"
  | "API_KEY_CREATED"
  | "API_KEY_REVOKED"
  | "AUDIT_CREATED";

export interface AdminEvent {
  type: AdminEventType;
  timestamp: string;
  tenantId: string;
  payload: Record<string, unknown>;
}

// ───── Engine & Repositories ─────

export interface AdminExecutionTrace {
  step: string;
  before: unknown;
  after: unknown;
  description: string;
}

export interface AdminActionResult<T = unknown> {
  success: boolean;
  data?: T;
  trace: AdminExecutionTrace[];
  errors: string[];
  metadata: {
    processingTimeMs: number;
    repositoryReads: number;
    repositoryWrites: number;
  };
}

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

export interface IAdminEngine {
  can(tenantId: string, userId: string, module: string, action: string): Promise<boolean>;
  authorize(tenantId: string, userId: string, module: string, action: string): Promise<void>;
  executeAction<T>(
    tenantId: string,
    sessionId: string,
    actionName: string,
    operation: () => Promise<T>
  ): Promise<AdminActionResult<T>>;
  simulateAdminOperation<T>(
    tenantId: string,
    actionName: string,
    operation: () => Promise<T>
  ): Promise<AdminActionResult<T>>;
}
