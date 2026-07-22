// ─────────────────────────────────────────────────────────────
// StoreReady Core — Pagination Utilities
// Standard PagedResult<T> model used by every list endpoint
// ─────────────────────────────────────────────────────────────

export interface PaginationParams {
  page: number;          // 1-indexed
  pageSize: number;      // items per page
  sortBy?: string;       // field name to sort by
  sortOrder?: "asc" | "desc";
}

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

export const DEFAULT_PAGE = 1;
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

/**
 * Slices an in-memory array into a paginated result.
 * Handles sorting if sortBy and sortOrder are provided.
 */
export function paginate<T>(
  items: T[],
  params: Partial<PaginationParams> = {}
): PagedResult<T> {
  const page = Math.max(1, params.page ?? DEFAULT_PAGE);
  const pageSize = Math.min(
    MAX_PAGE_SIZE,
    Math.max(1, params.pageSize ?? DEFAULT_PAGE_SIZE)
  );

  const sorted = [...items];

  if (params.sortBy) {
    const key = params.sortBy as keyof T;
    const order = params.sortOrder === "desc" ? -1 : 1;
    sorted.sort((a, b) => {
      const aVal = a[key];
      const bVal = b[key];
      if (aVal === null || aVal === undefined) return (bVal === null || bVal === undefined) ? 0 : -1 * order;
      if (bVal === null || bVal === undefined) return 1 * order;
      if (aVal < bVal) return -1 * order;
      if (aVal > bVal) return 1 * order;
      return 0;
    });
  }

  const total = sorted.length;
  const totalPages = Math.ceil(total / pageSize);
  const start = (page - 1) * pageSize;
  const end = start + pageSize;

  return {
    items: sorted.slice(start, end),
    page,
    pageSize,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrevious: page > 1,
  };
}

/** Creates an empty paged result */
export function emptyPage<T>(page = 1, pageSize = DEFAULT_PAGE_SIZE): PagedResult<T> {
  return {
    items: [],
    page,
    pageSize,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrevious: false,
  };
}
