// ─────────────────────────────────────────────────────────────
// StoreReady Core — Domain Event Types
// Standardized event contracts for cross-module communication
// ─────────────────────────────────────────────────────────────

export type DomainEventType =
  | "USER_CREATED"
  | "USER_UPDATED"
  | "USER_DISABLED"
  | "ROLE_CREATED"
  | "ROLE_UPDATED"
  | "ROLE_DELETED"
  | "SESSION_CREATED"
  | "SESSION_REVOKED"
  | "SESSION_EXPIRED"
  | "PASSWORD_CHANGED"
  | "PASSWORD_RESET"
  | "MFA_ENABLED"
  | "MFA_FAILED"
  | "API_KEY_CREATED"
  | "API_KEY_REVOKED"
  | "FEATURE_FLAG_UPDATED"
  | "SECURITY_INCIDENT_OPENED"
  | "SECURITY_INCIDENT_RESOLVED"
  | "AUDIT_RECORD_CREATED"
  | "CONFIG_CHANGED"
  | "CONFIG_ROLLED_BACK"
  | "PERMISSION_DENIED"
  | "SUSPICIOUS_LOGIN";

export interface DomainEvent<T = Record<string, unknown>> {
  id: string;
  type: DomainEventType;
  module: string;
  tenantId: string;
  userId: string;
  timestamp: string;
  correlationId: string;
  version: number;
  payload: T;
}
