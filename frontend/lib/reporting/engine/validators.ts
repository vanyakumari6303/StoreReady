// ─────────────────────────────────────────────────────────────
// Reporting Engine Filters Validators
// Validates date filter ranges bounds
// ─────────────────────────────────────────────────────────────

import { DashboardFilters } from "../types";

export interface FilterValidationResult {
  valid: boolean;
  errors: string[];
}

/**
 * Validates dashboard filter parameters.
 */
export function validateDashboardFilters(
  filters: DashboardFilters
): FilterValidationResult {
  const errors: string[] = [];

  if (!filters.dateFrom) {
    errors.push("Start date filter limit is missing.");
  }
  if (!filters.dateTo) {
    errors.push("End date filter limit is missing.");
  }

  const start = new Date(filters.dateFrom).getTime();
  const end = new Date(filters.dateTo).getTime();

  if (start > end) {
    errors.push("Invalid Date Range! Start date cannot exceed End date.");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
