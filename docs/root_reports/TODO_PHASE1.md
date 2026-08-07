# Phase 1 — Production Readiness TODO

## Status Legend
- `TODO` = not started
- `IN_PROGRESS` = currently being worked
- `DONE` = completed
- `BLOCKED` = waiting on external prerequisites

## 0. Evidence & Baseline (Before changes)
- [ ] Record current frontend lint status (run `frontend/npm run lint`)
- [ ] Record current frontend build status (run `frontend/npm run build`)
- [ ] Record current backend test status (run `backend/pytest`)
- [ ] Capture current Docker/compose status (`docker-compose -f docker-compose.prod.yml config`)

## 1. Authentication & security validation
- [ ] Re-run backend auth-related tests after FE changes (`pytest -k auth`)
- [ ] Validate tenant isolation enforcement on prod-like config

## 2. Fix critical lint errors (frontend)
- [ ] Run `frontend/npm run lint`
- [ ] Apply safe autofixes: `frontend/npm run lint -- --fix` (review diffs)
- [ ] Reduce lint errors to meet release gate (target: 0 errors)

## 3. Resolve accessibility (color contrast)
- [ ] Ensure browser automation tooling is installed (Playwright + axe)
- [ ] Run/verify contrast-focused checks on key pages (`/dashboard`, `/analytics`, `/orders`, `/login`)
- [ ] Fix any contrast failures (CSS tokens/styles)
- [ ] Re-run contrast checks

## 4. Verify unit/integration/E2E tests
- [ ] Re-run full backend test suite (`pytest`)
- [ ] If E2E exists/works: run E2E once on a stable browser project
- [ ] Record outputs in `TEST_REPORT.md` (or dedicated E2E report)

## 5. Validate database migrations
- [ ] Fresh DB: run Alembic to head on a clean docker DB
- [ ] Smoke test migrations: create tenant/user + read dashboard KPIs
- [ ] Confirm migrations compatible with prod docker config

## 6. Configure production secrets
- [ ] Rotate `JWT_SECRET_KEY` (no insecure default fallback)
- [ ] Confirm secrets injection in `docker-compose.prod.yml`
- [ ] Verify endpoints that require JWT work in prod-like environment

## 7. Verify Docker deployment
- [ ] Build & run prod docker-compose (`docker-compose -f docker-compose.prod.yml up --build -d`)
- [ ] Validate health/readiness endpoints
- [ ] Validate frontend is reachable and can load a key page

## 8. Manual production smoke testing
- [ ] Smoke: onboarding/tenant creation → login → dashboard
- [ ] Smoke: products → cart → checkout (COD or sandbox payment) → order status
- [ ] Smoke: shipping tracking update + customer portal timeline
- [ ] Smoke: admin login → settings → analytics
- [ ] Capture results in `FINAL_RELEASE_ASSESSMENT.md` (Phase 1 completed)

---

## Owner
- Release Validation Lead: TBD

## Dates
- Created: 2026-07-08

