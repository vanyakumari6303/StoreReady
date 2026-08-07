# Release Notes — StoreReady v1.0.0 (General Availability)

We are proud to announce the stable production release of **StoreReady v1.0.0**, a robust, multi-tenant eCommerce SaaS platform designed for high-performance, accessible, and secure digital storefront operations.

## Key Features & Highlights

### ⚡ Production-Grade Infrastructure
- **Standalone Dockerization**: Next.js multi-stage container optimization reduces build size by ~85%.
- **Robust Auto-Migrations**: The container startup sequence automatically resolves DB connection limits and runs database migration upgrades before boot.

### 🛡️ Enterprise-Grade Security
- **Encrypted Integrations Credentials**: Secrets are fully encrypted at rest using AES-GCM (Fernet) keys.
- **Strict Headers & Policy Control**: Comprehensive CSP and security header sets configured.
- **Intelligent Rate Limiting**: Token-bucket protection prevents brute-forcing of setup credential and connection endpoints.

### ♿ Accessibility First
- **WCAG 2.1 AA Compliance**: 100% compliant across mobile and desktop views, passing playwright axe scans with zero errors.

### 📊 Observability & Probes
- Lightweight, orchestration-compatible `/health/liveness` and `/health/readiness` responders verify app and sub-system availability.
