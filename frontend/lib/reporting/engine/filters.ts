// ─────────────────────────────────────────────────────────────
// Reporting Filters Engine
// Filters datasets by store and cashier scopes
// ─────────────────────────────────────────────────────────────

import { DashboardFilters } from "../types";

/**
 * Checks if a record scopes matching filter parameters.
 */
export function matchesFilters(
  recordTenantId: string,
  filters: DashboardFilters
): boolean {
  return recordTenantId === filters.tenantId;
}
