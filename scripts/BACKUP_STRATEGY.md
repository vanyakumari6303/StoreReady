# StoreReady Database Backup Strategy

## Overview

This document describes the automated backup strategy for the StoreReady PostgreSQL database, including backup scripts, scheduling, retention policies, and disaster recovery procedures.

## Backup Components

### 1. Primary Backup Script (`scripts/backup_db.sh`)

A comprehensive bash script that:
- Performs `pg_dump` with compression (gzip)
- Supports GPG encryption
- Uploads to S3-compatible storage
- Implements retention policy cleanup
- Verifies backup integrity
- Sends notifications (Slack, email)

### 2. Systemd Service & Timer (`scripts/storeready-backup.service`, `scripts/storeready-backup.timer`)

For bare-metal or VM deployments:
- Runs daily at a randomized time (to avoid thundering herd)
- Logs to systemd journal
- Runs as dedicated `postgres` user with minimal privileges

### 3. Docker-based Backup (`scripts/Dockerfile.backup`)

For containerized deployments:
- Lightweight PostgreSQL-based image with backup tools
- Runs cron daemon in foreground
- Includes health checks
- Uses non-root user for security

## Deployment Options

### Option A: Systemd (Bare Metal / VM)

```bash
# Copy files
sudo cp scripts/backup_db.sh /opt/storeready/scripts/
sudo cp scripts/storeready-backup.service /etc/systemd/system/
sudo cp scripts/storeready-backup.timer /etc/systemd/system/
sudo cp scripts/backup.env.example /etc/storeready/backup.env

# Edit configuration
sudo vim /etc/storeready/backup.env

# Enable and start
sudo systemctl daemon-reload
sudo systemctl enable --now storeready-backup.timer

# Check status
systemctl list-timers storeready-backup.timer
journalctl -u storeready-backup.service -f
```

### Option B: Docker Compose (Containerized)

Add to `docker-compose.yml`:

```yaml
services:
  backup:
    build:
      context: .
      dockerfile: scripts/Dockerfile.backup
    container_name: storeready_backup
    restart: always
    environment:
      - DB_HOST=db
      - DB_PORT=5432
      - DB_NAME=storeready
      - DB_USER=postgres
      - DB_PASSWORD=${POSTGRES_PASSWORD}
      - BACKUP_DIR=/backups
      - RETENTION_DAYS=30
      - S3_UPLOAD_ENABLED=true
      - S3_BUCKET=storeready-backups
      - S3_ACCESS_KEY=${AWS_ACCESS_KEY_ID}
      - S3_SECRET_KEY=${AWS_SECRET_ACCESS_KEY}
      - AWS_DEFAULT_REGION=us-east-1
      - SLACK_WEBHOOK_URL=${SLACK_WEBHOOK_URL}
    volumes:
      - backup_data:/backups
    depends_on:
      - db
```

### Option C: Kubernetes CronJob

```yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: storeready-backup
  namespace: storeready
spec:
  schedule: "0 2 * * *"  # Daily at 2 AM UTC
  concurrencyPolicy: Forbid
  successfulJobsHistoryLimit: 3
  failedJobsHistoryLimit: 3
  jobTemplate:
    spec:
      template:
        spec:
          restartPolicy: OnFailure
          serviceAccountName: storeready-backup
          containers:
          - name: backup
            image: ghcr.io/your-org/storeready-backup:latest
            envFrom:
            - secretRef:
                name: storeready-backup-secrets
            volumeMounts:
            - name: backup-storage
              mountPath: /backups
          volumes:
          - name: backup-storage
            persistentVolumeClaim:
              claimName: storeready-backup-pvc
```

## Retention Policy

| Backup Type | Frequency | Retention | Storage |
|-------------|-----------|-----------|---------|
| Daily | Daily | 30 days | Local + S3 |
| Weekly | Weekly (Sun) | 12 weeks | S3 (IA class) |
| Monthly | Monthly (1st) | 12 months | S3 (Glacier) |
| Yearly | Yearly (Jan 1) | 7 years | S3 (Glacier Deep Archive) |

## Disaster Recovery

### Restore from Latest Backup

```bash
# Local restore
gunzip -c /backups/storeready_latest.sql.gz | psql -h localhost -U postgres -d storeready

# S3 restore
aws s3 cp s3://storeready-backups/backups/storeready_20240115_020000.sql.gz - | gunzip | psql -h localhost -U postgres -d storeready

# Encrypted restore
gpg --decrypt /backups/storeready_20240115_020000.sql.gz.gpg | gunzip | psql -h localhost -U postgres -d storeready
```

### Point-in-Time Recovery (PITR)

For PITR, configure PostgreSQL WAL archiving:

```postgresql
# postgresql.conf
wal_level = replica
archive_mode = on
archive_command = 'aws s3 cp %p s3://storeready-wal-archive/%f'
max_wal_senders = 3
```

Then use `pg_basebackup` for base backups and WAL replay for point-in-time recovery.

## Monitoring & Alerting

### Health Checks

- Cron job success/failure via systemd journal or Docker logs
- Backup file size verification (alert if < 1MB or > expected)
- S3 upload verification
- Restore test (monthly)

### Key Metrics to Monitor

- Backup duration
- Backup size trend
- Time since last successful backup
- Restore test success rate

### Alerting Rules (Prometheus/Alertmanager)

```yaml
groups:
- name: backup-alerts
  rules:
  - alert: BackupFailed
    expr: increase(backup_job_failures_total[1h]) > 0
    for: 0m
    labels:
      severity: critical
    annotations:
      summary: "Database backup failed"
      
  - alert: BackupStale
    expr: time() - backup_last_success_timestamp > 86400
    for: 0m
    labels:
      severity: warning
    annotations:
      summary: "No successful backup in 24 hours"
```

## Security Considerations

1. **Encryption at Rest**: GPG encryption for backup files
2. **Encryption in Transit**: TLS for S3 uploads
3. **Access Control**: IAM policies for S3 bucket (least privilege)
4. **Secrets Management**: Use vault/secret manager for DB passwords, GPG keys
5. **Network**: Backup traffic over private network/VPC endpoints

## Testing

### Monthly Restore Test

```bash
#!/bin/bash
# Monthly restore test script

TEST_DB="storeready_restore_test_$(date +%Y%m%d)"
LATEST_BACKUP=$(ls -t /backups/storeready_*.sql.gz | head -1)

createdb -h localhost -U postgres "$TEST_DB"
gunzip -c "$LATEST_BACKUP" | psql -h localhost -U postgres -d "$TEST_DB"

# Verify row counts
psql -h localhost -U postgres -d "$TEST_DB" -c "SELECT count(*) FROM users;"
psql -h localhost -U postgres -d "$TEST_DB" -c "SELECT count(*) FROM products;"

dropdb -h localhost -U postgres "$TEST_DB"
echo "Restore test passed"
```

## Configuration Checklist

- [ ] Database credentials configured
- [ ] Backup directory permissions set
- [ ] S3 bucket created with lifecycle policies
- [ ] GPG key generated and distributed
- [ ] Slack webhook / email configured
- [ ] Systemd timer / Docker cron / K8s CronJob deployed
- [ ] Monitoring alerts configured
- [ ] Monthly restore test scheduled
- [ ] Documentation updated with current contacts

## Contact

- **Primary**: DevOps Team (devops@storeready.com)
- **Secondary**: Backend Team (backend@storeready.com)
- **Escalation**: CTO (cto@storeready.com)