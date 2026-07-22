# ADR-003: Versioned Multi-Tenant Storage Envelope

## Status
Approved

## Context
Multi-tenant storefront data must remain strictly isolated. Raw localStorage inputs cause cross-tenant leaks and lack schema versioning.

## Decision
All stored JSON records wrap data with `version` and `tenantId` parameters. Low-level reads parse structures using a dynamic validator that handles upgrades automatically.

## Consequences
- **Positive**: Strict data boundaries. Clean database migration paths.
- **Negative**: Adds small serialization overhead.
