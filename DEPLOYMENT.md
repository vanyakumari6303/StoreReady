# StoreReady Production Deployment Guide

This guide details how to build and launch StoreReady v1.0.0 in a production environment.

## Prerequisites
- Docker Engine v24.0+ and Docker Compose v2.20+
- PostgreSQL v15+ database (if using external instance)
- Redis v7+ (if using external instance)
- Domain names with SSL certificates (Nginx, Caddy, or ALB reverse proxy)

---

## Step 1: Environment Settings
Create a production `.env` inside both `/frontend` and `/backend` directories based on the respective `.env.example` templates:

### Backend `.env` Required Configurations
```bash
ENVIRONMENT=production
DATABASE_URL=postgresql+asyncpg://<username>:<password>@<db-host>:5432/<dbname>
REDIS_URL=redis://<redis-host>:6379/0
JWT_SECRET_KEY=<secure-hex-key>
INTEGRATIONS_ENCRYPTION_KEY=<fernet-base64-key>
```

### Frontend `.env` Required Configurations
```bash
NEXT_PUBLIC_API_URL=https://api.yourdomain.com
```

---

## Step 2: Build & Start Containers
Launch the application cluster using the production compose configuration:

```bash
docker compose -f docker-compose.yml up --build -d
```

On start:
1. `backend/entrypoint.sh` executes PostgreSQL connection polling.
2. Once connected, Alembic database migrations (`alembic upgrade head`) execute automatically.
3. The backend API boots via Uvicorn.
4. The Next.js standalone runner boots on port 3000.

---

## Step 3: Verify Probes & Health
To ensure the deployment succeeded:

- **Liveness Probe**: `curl http://localhost:8000/api/v1/health/liveness` (Returns HTTP 200 `{"status": "alive"}`)
- **Readiness Probe**: `curl http://localhost:8000/api/v1/health/readiness` (Checks database & Redis connection health)
