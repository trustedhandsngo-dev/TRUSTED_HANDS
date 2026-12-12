# Environment variables

Templates: `backend/.env.example`, `frontend/.env.example`, and `.env.example` (Docker Compose). Invalid or missing values stop the API at start-up with a message naming them. Never commit real values.

## Backend
| Variable | Required | Default | Notes |
|---|---|---|---|
| `NODE_ENV` | | `development` | `development`, `test` or `production` |
| `PORT` | | `5000` | |
| `MONGODB_URI` | **Yes** | | Must be a replica set. Secret |
| `JWT_ACCESS_SECRET` | **Yes** | | 32+ characters. Secret |
| `JWT_REFRESH_SECRET` | **Yes** | | 32+ characters, different from the others. Secret |
| `DATA_ENCRYPTION_KEY` | **Yes** | | 32+ characters. Encrypts PAN numbers, two-factor secrets and backups, and signs download links. **Losing or changing it makes existing encrypted data unreadable** |
| `ACCESS_TOKEN_EXPIRES_IN` | | `15m` | |
| `REFRESH_TOKEN_EXPIRES_IN` | | `7d` | Whole days only |
| `FRONTEND_URL` | In production | `http://localhost:5173` | Used in emails, sitemap and the allowed origin |
| `CORS_ORIGINS` | | | Extra origins, comma separated |
| `BACKEND_URL` | | `http://localhost:5000` | |
| `COOKIE_DOMAIN` | | | Leave blank with the proxied setup |
| `COOKIE_SECURE` | | true in production | `false` only for plain-HTTP local trials |
| `COOKIE_SAMESITE` | | `lax` | `lax`, `strict`, `none` |
| `TRUST_PROXY` | | `1` | Number of proxies in front of the API. Affects rate limiting |
| `CLOUDINARY_CLOUD_NAME` | For Cloudinary | | |
| `CLOUDINARY_API_KEY` | For Cloudinary | | Secret |
| `CLOUDINARY_API_SECRET` | For Cloudinary | | Secret |
| `CLOUDINARY_FOLDER` | | `ngo-platform` | |
| `STORAGE_MAX_FILE_MB` | | `10` | Largest image or document the storage plan accepts. Cloudinary's free plan allows 10 MB; raise this only after upgrading the plan (Plus 20, Advanced 40). |
| `ALLOW_LOCAL_STORAGE` | | `false` | Must be `true` to run production without Cloudinary |
| `UPLOAD_DIR` | | `uploads` | Local storage folder |
| `BREVO_API_KEY` | For email | | Secret |
| `BREVO_SENDER_EMAIL` | For email | | Verified sender. Both are needed or email stays in preview mode |
| `BREVO_SENDER_NAME` | | organisation name | |
| `ADMIN_EMAIL` | | | Default address for `create-admin` |
| `ADMIN_SETUP_SECRET` | | | 16+ characters enables `/admin/setup` while no Super Admin exists. Remove after use. Secret |
| `RATE_LIMIT_ENABLED` | | `true` | Keep on outside automated tests |
| `SLOW_REQUEST_MS` | | `1500` | Requests slower than this are logged as warnings; `0` turns it off |
| `BACKUP_ENABLED` | | `false` | Daily scheduled backup |
| `BACKUP_DIR` | | `backups` | |
| `BACKUP_HOUR_UTC` | | `20` | 20:00 UTC is 01:30 IST |
| `BACKUP_RETENTION_DAYS` | | `30` | The newest successful backup is always kept |

`ADMIN_PASSWORD` may be set for a single `create-admin` command; do not store it in `.env`.

## Frontend (public: visible to every visitor)
| Variable | Default | Notes |
|---|---|---|
| `VITE_API_URL` | `/api/v1` | Keep relative |
| `VITE_SITE_URL` | browser address | Canonical and sharing links. Set at build time |
| `API_PROXY_TARGET` | `http://localhost:5000` | Vite dev and preview server only |

Never place a database address, JWT secret, Cloudinary secret, Brevo key or setup secret in a `VITE_` variable.

## Docker Compose only
| Variable | Default | Notes |
|---|---|---|
| `MONGO_USER`, `MONGO_PASSWORD` | required | Letters and digits |
| `PUBLIC_URL` | `http://localhost:8080` | Becomes `FRONTEND_URL`, `BACKEND_URL` and `VITE_SITE_URL` |
| `HTTP_PORT` | `8080` | Published website port |
| `MONGO_IMAGE`, `NODE_IMAGE`, `NGINX_IMAGE` | official images | Overrides |
| `MONGO_PORT`, `API_PORT` | `27017`, `5000` | Development stack only |

## Tests
| Variable | Default |
|---|---|
| `MONGODB_TEST_URI` | `mongodb://127.0.0.1:27017/?replicaSet=rs0` (databases `ngo_test_*` are erased) |
| `E2E_MONGODB_URI` | `mongodb://127.0.0.1:27017/ngo_platform_e2e?replicaSet=rs0` (erased; name must end `_e2e`) |
| `E2E_API_PORT`, `E2E_WEB_PORT` | `5055`, `4273` |
| `E2E_SCREENSHOTS` | folder for responsive-test screenshots |
