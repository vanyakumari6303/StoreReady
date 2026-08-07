# StoreReady Production Go-Live Checklist

Complete this checklist before routing production domain traffic to the StoreReady cluster.

## 1. Secrets & Encryption Key Audit
- [ ] `JWT_SECRET_KEY` has been rotated away from development defaults.
- [ ] `INTEGRATIONS_ENCRYPTION_KEY` is set to a secure Fernet key.
- [ ] No `.env` or configuration files with secrets are committed in git.

## 2. Infrastructure & Connection Audits
- [ ] PostgreSQL connection pool settings (`REDIS_MAX_CONNECTIONS` / DB parameters) are sized correctly.
- [ ] Database backup cron jobs are active.
- [ ] SSL certificates (Let's Encrypt / custom CA) are active on all public domains.
- [ ] UFW/Security Groups block public TCP access to PostgreSQL (5432) and Redis (6379).

## 3. Operations & Observability
- [ ] Container auto-restart policies are set to `always` or `unless-stopped`.
- [ ] Structured logging level set to `INFO` or `WARNING` to control disk overhead.
- [ ] `/health/readiness` is configured as the orchestration readiness probe.
