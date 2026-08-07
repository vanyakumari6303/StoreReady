# TODO_PHASE3.md — Implementation plan tracker

## Step 0 — Evidence baseline (no code changes)
- [x] Run backend: mypy with configured file
- [x] Run backend: mypy (expected gate)
- [x] Run backend: pytest
- [x] Run frontend: npm run lint (expected gate: 0 errors)
- [x] Run frontend: npm run build
- [x] Decide browser tooling status (playwright installed?); verified installed and run (Chromium/Webkit/Safari pass, Firefox environment-blocked)


## Step 1 — Backend mypy hardening
- [x] Fix remaining mypy errors until mypy passes or list remaining accurately (mypy passes with 0 errors)
- [x] Re-run backend mypy and record results

## Step 2 — Frontend ESLint hardening
- [x] Run eslint auto-fix where safe: npm run lint -- --fix
- [x] Fix all eslint errors until 0 errors (warnings allowed)
- [x] Re-run frontend lint and record results

## Step 3 — Browser/a11y/perf verification (only if tooling is available)
- [x] Install Playwright + axe tooling if needed
- [x] Run accessibility spec (Chromium, Webkit, Mobile Chrome, and Mobile Safari pass; Firefox environment-blocked)
- [x] Run any existing Playwright suite
- [x] Record results; if blocked, keep Phase status BLOCKED with reason

## Step 4 — Documentation consistency
- [x] Update PHASE3_PROGRESS.md to remove contradictions
- [x] Add exact “verification commands run” and pass/fail for each gate
- [x] Align wording with FINAL_RELEASE_ASSESSMENT.md decision matrix

## Step 5 — Final validation matrix
- [x] Re-run backend tests + frontend build after doc updates (optional but recommended)
- [x] Confirm Phase 3 status reflects actual gates (no overstating)

