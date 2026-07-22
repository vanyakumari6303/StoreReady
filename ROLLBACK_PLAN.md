# StoreReady Production Rollback Playbook

Use this document to restore service if a production deployment of StoreReady v1.0.0 fails health checks.

## Scenario A: Frontend/Backend Container Start Failures
If the new containers fail readiness checks after launch:

1. **Revert Images**: Set image tags to the previous stable release version (e.g. `v0.9.x` or previous git hash).
2. **Restart Compose**:
   ```bash
   docker compose down
   docker compose up -d
   ```
3. **Verify Health**: Run curls on `/health/liveness` to confirm API recovery.

---

## Scenario B: Database Schema Rollback
If a database schema migration causes schema errors:

1. **Check Migrations Status**:
   ```bash
   alembic current
   ```
2. **Downgrade Schema**: Run Alembic downgrade to rollback to the last verified migration:
   ```bash
   alembic downgrade -1
   ```
3. **Restore Backup**: If migration downgrade fails, execute a SQL restore from the snapshot taken right before deployment:
   ```bash
   pg_restore -U postgres -d storeready -h localhost /backups/pre-deploy-snapshot.sql
   ```
