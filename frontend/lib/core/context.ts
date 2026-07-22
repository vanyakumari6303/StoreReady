// ─────────────────────────────────────────────────────────────
// StoreReady Core — Request Context
// Standard execution boundary for every engine invocation
// ─────────────────────────────────────────────────────────────

export interface RequestContext {
  tenantId: string;
  userId: string;
  roleId: string;
  storeId: string;
  sessionId: string;
  permissions: string[];
  correlationId: string;
  requestId: string;
  traceId: string;
  locale: string;
  timezone: string;
}

export function createRequestContext(partial: Partial<RequestContext>): RequestContext {
  const correlationId = partial.correlationId || `corr_${Date.now()}`;
  return {
    tenantId: partial.tenantId || "default",
    userId: partial.userId || "anonymous",
    roleId: partial.roleId || "role_guest",
    storeId: partial.storeId || "store_01",
    sessionId: partial.sessionId || "",
    permissions: partial.permissions || [],
    correlationId,
    requestId: partial.requestId || `req_${Date.now()}`,
    traceId: partial.traceId || `trc_${correlationId}`,
    locale: partial.locale || "en-IN",
    timezone: partial.timezone || "Asia/Kolkata",
  };
}
