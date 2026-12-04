# API documentation

Base URL: `/api/v1`. In a deployment the website proxies `/api` to the backend, so browsers use the website's own address.

## Conventions

Success:

```json
{ "success": true, "message": "Saved", "data": {}, "meta": { "page": 1, "limit": 20, "total": 42, "pages": 3 } }
```

Failure:

```json
{ "success": false, "message": "Please correct the highlighted fields", "code": "OPTIONAL_CODE", "errors": [{ "field": "email", "message": "Enter a valid email address" }] }
```

| Status | Meaning |
|---|---|
| 200, 201 | Done |
| 400 | Invalid input; `errors` names the fields |
| 401 | Not signed in, or the session ended |
| 403 | Signed in but not permitted |
| 404 | Not found (also used to hide records you may not see) |
| 409 | Conflicts with the current state (duplicate, already processed, in use) |
| 413 | Upload too large |
| 429 | Rate limit reached |
| 500 | Unexpected error; details are logged, not returned |

**List parameters:** `page`, `limit` (maximum 100), `search`, `sort` (field name, `-` for descending), `from`, `to` (dates).

**Error codes:** `TOKEN_INVALID`, `SESSION_ENDED`, `NO_SESSION`, `BAD_CREDENTIALS`, `CHALLENGE_EXPIRED`, `BAD_CODE`, `PASSWORD_CHANGE_REQUIRED`, `TWO_FACTOR_REQUIRED`, `NOT_APPROVED`, `BAD_ORIGIN`, `CSRF`.

## Authentication

1. `POST /auth/login` with `{ "email", "password", "portal": "admin" | "volunteer" }`.
2. Send the returned `accessToken` as `Authorization: Bearer <token>`. It is short lived (15 minutes by default).
3. The refresh token is an `httpOnly` cookie (`ngo_refresh`, path `/api/v1/auth`). `POST /auth/refresh` with the header `X-Requested-With: XMLHttpRequest` rotates it and returns a new access token. Reusing an old refresh token ends the session.
4. Accounts with two-factor authentication receive a `challenge` from step 1 and complete it with `POST /auth/2fa/verify`.

Every protected request re-checks the account, session and role, so deactivation and permission changes apply immediately.

**Access column:** *Public* needs nothing. *Signed in* needs an access token. *Staff* needs an administrator account (with any pending password change and required two-factor setup completed) holding the listed permission. The Super Admin holds every permission. Some handlers apply further ownership checks, described in the purpose column.

## Protections applied to every request

- 1,500 requests per 15 minutes per IP address under `/api`; stricter limits are listed per route.
- Writes carrying an `Origin` header outside `FRONTEND_URL` / `CORS_ORIGINS` are refused.
- Keys beginning with `$`, containing `.`, or naming object prototype members are refused.
- JSON bodies are limited to 300 KB. Uploads: images 5 MB, videos 50 MB, documents 10 MB, at most 12 files. Type is detected from file contents and must match the extension.

## Health

| Path | Purpose |
|---|---|
| `GET /health`, `GET /api/v1/health` | 200 when the database is connected, otherwise 503 |
| `GET /health/live` | The process is running |

An unknown route returns 404 with the message `No API route for METHOD /path`.

