# ADR-001: Clean Business Logic Isolation

## Status
Approved

## Context
React components tend to accumulate business calculations (taxes, discounts, status state evaluations). This creates code replication and raises regression risks as multi-channel clients (POS terminals, CRM overlays, procurement invoices) are integrated.

## Decision
All core business calculations must reside under pure TypeScript structures within `lib/promotions/`. React components are strictly view-only, consuming returnedtraces.

## Consequences
- **Positive**: Zero pricing formula drift. Simplified future FastAPI backend porting.
- **Negative**: Requires translation adapters mapping domain payloads to `PromotionExecutionContext`.
