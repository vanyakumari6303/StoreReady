#!/bin/sh
set -e

# Wait for PostgreSQL
python -c "
import socket
import time
import os
from urllib.parse import urlparse

db_url = os.environ.get('DATABASE_URL', '')
if db_url:
    cleaned_url = db_url.replace('+asyncpg', '')
    try:
        parsed = urlparse(cleaned_url)
        host = parsed.hostname or 'db'
        port = parsed.port or 5432
        
        print(f'Waiting for PostgreSQL at {host}:{port}...', flush=True)
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        s.settimeout(2)
        for i in range(45):
            try:
                s.connect((host, port))
                s.close()
                print('PostgreSQL is up and accepting connections!', flush=True)
                break
            except Exception:
                time.sleep(1)
        else:
            print('Warning: PostgreSQL port check timed out, proceeding anyway.', flush=True)
    except Exception as e:
        print(f'Database wait script failed: {e}, proceeding...', flush=True)
else:
    print('DATABASE_URL environment variable is not defined, skipping wait check.', flush=True)
"

# Run Alembic migrations
echo "Executing Alembic database migrations..."
alembic upgrade head

# Start Uvicorn
echo "Starting FastAPI server..."
exec uvicorn app.main:app --host 0.0.0.0 --port 8000
