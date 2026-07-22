#!/bin/bash
# Automated PostgreSQL Backup Script for StoreReady
# This script performs daily backups with retention policy

set -euo pipefail

# Configuration
DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
DB_NAME="${DB_NAME:-storeready}"
DB_USER="${DB_USER:-postgres}"
DB_PASSWORD="${DB_PASSWORD:-postgres}"
BACKUP_DIR="${BACKUP_DIR:-/backups}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"
S3_BUCKET="${S3_BUCKET:-}"
AWS_REGION="${AWS_REGION:-us-east-1}"
ENCRYPTION_KEY="${ENCRYPTION_KEY:-}"

# Timestamp for backup filename
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="${BACKUP_DIR}/${DB_NAME}_${TIMESTAMP}.sql.gz"
LATEST_SYMLINK="${BACKUP_DIR}/${DB_NAME}_latest.sql.gz"

# Create backup directory if it doesn't exist
mkdir -p "${BACKUP_DIR}"

# Logging function
log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*"
}

# Check if required tools are available
check_dependencies() {
    for cmd in pg_dump gzip; do
        if ! command -v "${cmd}" &> /dev/null; then
            log "ERROR: ${cmd} not found in PATH"
            exit 1
        fi
    done
}

# Perform database backup
perform_backup() {
    log "Starting backup of ${DB_NAME}..."

    export PGPASSWORD="${DB_PASSWORD}"

    if pg_dump \
        --host="${DB_HOST}" \
        --port="${DB_PORT}" \
        --username="${DB_USER}" \
        --dbname="${DB_NAME}" \
        --no-password \
        --verbose \
        --format=plain \
        --no-owner \
        --no-acl \
        | gzip -9 > "${BACKUP_FILE}"; then

        log "Backup completed: ${BACKUP_FILE}"

        # Create/update symlink to latest backup
        ln -sf "$(basename "${BACKUP_FILE}")" "${LATEST_SYMLINK}"

        # Get backup size
        BACKUP_SIZE=$(du -h "${BACKUP_FILE}" | cut -f1)
        log "Backup size: ${BACKUP_SIZE}"

        return 0
    else
        log "ERROR: Backup failed"
        rm -f "${BACKUP_FILE}"
        return 1
    fi
}

# Encrypt backup if encryption key is provided
encrypt_backup() {
    if [[ -n "${ENCRYPTION_KEY}" ]]; then
        log "Encrypting backup..."
        if gpg --symmetric --cipher-algo AES256 --passphrase "${ENCRYPTION_KEY}" \
            --output "${BACKUP_FILE}.gpg" "${BACKUP_FILE}"; then
            log "Backup encrypted: ${BACKUP_FILE}.gpg"
            rm "${BACKUP_FILE}"
            BACKUP_FILE="${BACKUP_FILE}.gpg"
            return 0
        else
            log "ERROR: Encryption failed"
            return 1
        fi
    fi
    return 0
}

# Upload to S3 if bucket is configured
upload_to_s3() {
    if [[ -n "${S3_BUCKET}" ]]; then
        log "Uploading backup to S3..."

        if command -v aws &> /dev/null; then
            if aws s3 cp "${BACKUP_FILE}" "s3://${S3_BUCKET}/backups/$(basename "${BACKUP_FILE}")" \
                --region "${AWS_REGION}" --storage-class STANDARD_IA; then
                log "Backup uploaded to S3: s3://${S3_BUCKET}/backups/$(basename "${BACKUP_FILE}")"
                return 0
            else
                log "ERROR: S3 upload failed"
                return 1
            fi
        else
            log "WARNING: AWS CLI not installed, skipping S3 upload"
        fi
    fi
    return 0
}

# Clean up old backups based on retention policy
cleanup_old_backups() {
    log "Cleaning up backups older than ${RETENTION_DAYS} days..."

    # Local cleanup
    find "${BACKUP_DIR}" -type f -name "${DB_NAME}_*.sql.gz*" -mtime +${RETENTION_DAYS} -delete

    # S3 cleanup (if configured)
    if [[ -n "${S3_BUCKET}" ]] && command -v aws &> /dev/null; then
        aws s3 ls "s3://${S3_BUCKET}/backups/" --region "${AWS_REGION}" | while read -r line; do
            FILE_DATE=$(echo "${line}" | awk '{print $1}')
            FILE_NAME=$(echo "${line}" | awk '{print $4}')
            if [[ -n "${FILE_DATE}" && -n "${FILE_NAME}" ]]; then
                FILE_EPOCH=$(date -d "${FILE_DATE}" +%s 2>/dev/null || date -j -f "%Y-%m-%d" "${FILE_DATE}" +%s 2>/dev/null)
                CURRENT_EPOCH=$(date +%s)
                AGE_DAYS=$(( (CURRENT_EPOCH - FILE_EPOCH) / 86400 ))
                if [[ ${AGE_DAYS} -gt ${RETENTION_DAYS} ]]; then
                    aws s3 rm "s3://${S3_BUCKET}/backups/${FILE_NAME}" --region "${AWS_REGION}"
                    log "Deleted old S3 backup: ${FILE_NAME}"
                fi
            fi
        done
    fi

    log "Cleanup completed"
}

# Verify backup integrity
verify_backup() {
    log "Verifying backup integrity..."

    if [[ "${BACKUP_FILE}" == *.gpg ]]; then
        # Decrypt and verify
        if gpg --decrypt --passphrase "${ENCRYPTION_KEY}" "${BACKUP_FILE}" | gzip -t; then
            log "Backup verification passed (encrypted)"
            return 0
        else
            log "ERROR: Backup verification failed (encrypted)"
            return 1
        fi
    else
        # Verify gzip integrity
        if gzip -t "${BACKUP_FILE}"; then
            log "Backup verification passed"
            return 0
        else
            log "ERROR: Backup verification failed"
            return 1
        fi
    fi
}

# Send notification (email, Slack, etc.)
send_notification() {
    local status="$1"
    local message="$2"

    # Slack webhook
    if [[ -n "${SLACK_WEBHOOK_URL:-}" ]]; then
        curl -X POST -H 'Content-type: application/json' \
            --data "{\"text\":\"StoreReady Backup ${status}: ${message}\"}" \
            "${SLACK_WEBHOOK_URL}" > /dev/null 2>&1 || true
    fi

    # Email (requires mailutils)
    if [[ -n "${NOTIFICATION_EMAIL:-}" ]] && command -v mail &> /dev/null; then
        echo "${message}" | mail -s "StoreReady Backup ${status}" "${NOTIFICATION_EMAIL}" || true
    fi
}

# Main execution
main() {
    log "=== StoreReady Database Backup Started ==="
    log "Database: ${DB_NAME}@${DB_HOST}:${DB_PORT}"
    log "Backup directory: ${BACKUP_DIR}"
    log "Retention: ${RETENTION_DAYS} days"

    check_dependencies

    if perform_backup; then
        if encrypt_backup && verify_backup && upload_to_s3 && cleanup_old_backups; then
            log "=== Backup completed successfully ==="
            send_notification "SUCCESS" "Database backup completed successfully. File: $(basename "${BACKUP_FILE}")"
            exit 0
        else
            log "=== Backup failed during post-processing ==="
            send_notification "FAILED" "Database backup failed during post-processing"
            exit 1
        fi
    else
        log "=== Backup failed ==="
        send_notification "FAILED" "Database backup failed"
        exit 1
    fi
}

# Run main function
main "$@"