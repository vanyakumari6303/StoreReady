# Phase 3 - Code Quality Continuation Todo

## Remaining Frontend `any` Types (from progress file)
- [ ] Fix `lib/promotions/engine/plugins/index.ts` lines 82, 94, 178: `(current as any).reachScore`
- [ ] Verify/fix `lib/crm/types.ts` line 66 - `metadata?: Record<string, any>`
- [ ] Verify/fix `lib/crm/client-storage.ts` line 78 - `metadata?: Record<string, any>`
- [ ] Fix `lib/crm/engine/validators.ts` line 45 - `profile as any`
- [ ] Fix remaining `any[]` in function signatures across promotion/adapters/reporting files

## Linting
- [ ] Run `npm run lint -- --fix` in frontend for auto-fixable issues
- [ ] Fix remaining `@typescript-eslint/no-unused-vars` warnings
- [ ] Fix `react-hooks/exhaustive-deps` warnings
- [ ] Fix `@typescript-eslint/prefer-const` warnings

## Backend (mypy) - 153 errors in 38 files
- [ ] Add `from __future__ import annotations` to all model files
- [ ] Fix Optional types without explicit `Optional[]`
- [ ] Fix `Any` type usage in services
- [ ] Fix untyped function bodies not checked

## Refactoring Large Files (>10KB)
- [ ] `lib/store-templates/products.ts` (22KB)
- [ ] `lib/catalog/products.ts` (22KB)
- [ ] `lib/analytics/analytics-calculations.ts` (20KB)
- [ ] `lib/procurement/procurement-engine.ts` (18KB)
- [ ] `backend/app/services/job_scheduler.py` (25KB)
- [ ] `backend/app/services/shipping_provider.py` (22KB)
- [ ] `backend/app/services/notification_service.py` (21KB)
- [ ] Add `from __future__ import annotations` to all backend model files

## Testing
- [ ] Run full backend test suite with coverage
- [ ] Run frontend Playwright tests (28/30 passing - fix 2 skipped)
- [ ] Run full frontend test suite with coverage

## Documentation
- [ ] Documentation audit