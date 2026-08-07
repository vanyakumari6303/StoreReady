# Changelog

All notable changes to the StoreReady project will be documented in this file.

## [1.0.0] - 2026-07-15

### Added
- **Multi-Tenant SaaS Foundation**: Fully functional multi-tenant routing, context-tracking, and workspace dynamic provisioning.
- **Keys Management Dashboard**: Interactive credentials forms to register Razorpay, Twilio, WhatsApp Cloud, Delhivery, and Shiprocket API details with status tags and test connections.
- **Self-Healing Container Setup**: Backend PostgreSQL connection socket checker in `entrypoint.sh` executing dynamic Alembic migrations.
- **Monitoring Probes**: Added standard Kubernetes-compliant `/health/liveness` and `/health/readiness` check endpoints.

### Changed
- **Secure Credentials Handling**: Switched credentials storage to industry-standard AES-GCM (Fernet) client-side encryption.
- **Next.js Standalone Build**: Configured production builds targeting standalone trace folders for small production image footprints.
- **Performance dynamic import splitting**: Split off heavy Recharts rendering in CRM and analytics pages.

### Fixed
- **WCAG 2.1 AA Accessibility violations**: Scanned and resolved all color contrast, missing form label description, and viewport accessibility issues.
- **Playwright Test Matcher Types**: Corrected TypeScript types on `.toBeFocused()` in keyboard navigation tests.
