# Docker guide

## What is included
| File | Purpose |
|---|---|
| `docker-compose.yml` | Production-style stack: MongoDB (with sign-in), API, website on nginx |
| `docker-compose.dev.yml` | Development stack with live reload |
| `backend/Dockerfile`, `frontend/Dockerfile` | Multi-stage images; the API runs as a non-root user and has a health check |
| `docker/mongo/` | Creates the database key, replica set and user on first start |
| `.env.example` | Values read by Compose |

Requirements: Docker Engine 24 or newer with Compose v2.

## Run the production-style stack

```bash
cp .env.example .env
```

Fill in `MONGO_USER`, `MONGO_PASSWORD` (letters and digits only) and three different secrets (`openssl rand -base64 48`). For a local trial keep `PUBLIC_URL=http://localhost:8080` and `COOKIE_SECURE=false`.

```bash
docker compose up -d --build --wait
docker compose exec backend npm run create-admin -- --email=you@example.org --name="Your Name"
```

Open http://localhost:8080 (admin: `/admin/login`).

Optional demonstration content (the container runs in production mode, so `--force` is required; use it only on an empty trial installation):

```bash
docker compose exec backend npm run seed -- --activity --force
docker compose exec backend npm run seed -- --remove
```

Only the website port is published. The API and database are reachable only inside the Compose network.

## Everyday commands
```bash
docker compose ps
docker compose logs -f backend
docker compose restart backend
docker compose down              # stop; data is kept
docker compose down -v           # stop and DELETE database, uploads and backups
docker compose up -d --build     # apply a code update
docker compose exec backend npm run db:indexes
```

## Data and backups
Volumes: `mongo-data`, `uploads`, `backups`.

```bash
docker compose exec backend npm run backup
docker compose exec backend ls backups
docker compose cp backend:/app/backups/<file>.ngobak .
docker compose exec backend npm run restore -- backups/<file>.ngobak --verify
docker compose exec backend npm run restore -- backups/<file>.ngobak --confirm=ngo_platform --drop
```

- Set `BACKUP_ENABLED=true` for a daily backup.
- Keep copies on another machine, and keep `DATA_ENCRYPTION_KEY` separately: a backup cannot be opened without it.
- A backup contains the database only. Copy the `uploads` volume as well when Cloudinary is not used:
  `docker compose cp backend:/app/uploads ./uploads-copy`
- `--drop` replaces existing collections. Stop other writers first and test on a copy.

## HTTPS
Put a TLS proxy in front of port 8080, then set `PUBLIC_URL=https://your.domain`, `COOKIE_SECURE=true`, `TRUST_PROXY=2`, and publish the port on localhost only. See the deployment guide.

## Development stack
```bash
docker compose -f docker-compose.dev.yml up
docker compose -f docker-compose.dev.yml exec backend npm run create-admin -- --email=you@example.org --name="Your Name"
```
Website http://localhost:5173, API http://localhost:5000. MongoDB listens on 127.0.0.1 **without a password**; use it only on your own computer. If a port is taken, set `MONGO_PORT` or `API_PORT`.

## Image overrides
`MONGO_IMAGE`, `NODE_IMAGE` and `NGINX_IMAGE` select different base images, for example from a private registry.

## What has been tested
The build, health checks, administrator creation, seeding, browser journeys through nginx, large upload, restart persistence, backup and restore, database authentication and the development stack were exercised **using locally assembled substitute base images**, because the build environment could not download the official `node`, `nginx` and `mongo` images. Run the stack once with the official images before relying on it; the CI workflow includes that step.

## Troubleshooting
| Symptom | Fix |
|---|---|
| Compose reports a variable must be set | Complete `.env` |
| `mongo` stays unhealthy | `docker compose logs mongo`; the password must be letters and digits. Changing it after first start does not change the stored user |
| Sign-in refused | `PUBLIC_URL` must match the browser address exactly; rebuild after changing it |
| Signed out on reload | `COOKIE_SECURE=false` is needed for plain-HTTP trials |
| Upload rejected as too large | Per-file limits apply; nginx accepts 120 MB per request |
