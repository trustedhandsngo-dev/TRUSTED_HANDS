# Deployment guide

Nothing has been deployed as part of this delivery. The configuration files below have not been run against Render, Vercel, Atlas, Cloudinary or Brevo.

## Before you start
| You need | Used for |
|---|---|
| A domain name | Website and email sender |
| MongoDB Atlas cluster (option A) | Database |
| Cloudinary account | Permanent media storage and off-site backup copies |
| Brevo account and a verified sender or domain | Email |
| A private place for secrets | Especially `DATA_ENCRYPTION_KEY` |

Never commit `.env` files. Enter secrets only in the hosting provider's settings.

## Option A: Vercel (website) + Render (API) + Atlas (database)

### 1. Put the code in a private Git repository
```bash
cd ngo-platform
git init -b main && git add . && git status
```
Before committing, check that no `.env`, `uploads` or `backups` files are listed. Create a **private** repository on GitHub, then `git remote add origin <url>` and `git push -u origin main`. The included GitHub Actions workflow runs lint, tests, build, browser tests and a container start-up on pushes to `main`.

### 2. Atlas
1. Create a cluster and a database user with a long random password and read/write access to one database.
2. Under network access, allow your API host's outbound addresses. If the host has no fixed address, allowing all addresses relies entirely on the password; prefer a fixed address.
3. Copy the connection string (Connect → Drivers) and add the database name, for example `mongodb+srv://<user>:<password>@<cluster>/ngo_platform?retryWrites=true&w=majority`. Percent-encode special characters in the password.
4. Indexes: the API creates them when it starts. To build them beforehand, or after an upgrade, run `npm run db:indexes` with `MONGODB_URI` set.
5. Backups: turn on Atlas backups if your tier offers them, and enable the application backup described below.

### 3. Render (API)
1. New → Blueprint and select the repository (`render.yaml`), or create a web service by hand:

| Setting | Value |
|---|---|
| Runtime | Node (version 22) |
| Root directory | `backend` |
| Build command | `npm ci --omit=dev` |
| Start command | `npm start` |
| Health check path | `/health` |

2. Set `NODE_ENV=production`, `MONGODB_URI`, `FRONTEND_URL` (the website address, no trailing slash), `BACKEND_URL`, and the Cloudinary and Brevo values. `FRONTEND_URL` is the allowed browser origin; add any others (for example a preview address) to `CORS_ORIGINS`. The blueprint generates the three secrets; **copy `DATA_ENCRYPTION_KEY` somewhere safe**.
3. `TRUST_PROXY` is the number of proxies in front of the API (the blueprint uses 2 because requests arrive through Vercel and Render). Verify it: sign in, then check that the address shown under Account and security → Signed-in devices is your own public address.
4. Open `https://<api-host>/health`.

Production refuses to start without Cloudinary unless `ALLOW_LOCAL_STORAGE=true`. Do not use local storage on a host without a persistent disk: files are lost on restart.

### 4. First administrator
Use the host's shell: `npm run create-admin -- --email=you@example.org --name="Your Name"`.
Without a shell: set `ADMIN_SETUP_SECRET` (16+ characters), open `https://<website>/admin/setup`, then delete the variable.

### 5. Vercel (website)
1. In `frontend/vercel.json` replace every `REPLACE-WITH-YOUR-API-HOST` with the API host name, and commit.
2. Import the repository and set:

| Setting | Value |
|---|---|
| Framework preset | Vite |
| Root directory | `frontend` |
| Build command | `npm run build` |
| Output directory | `dist` |
| Environment variables | `VITE_API_URL=/api/v1`, `VITE_SITE_URL=https://your.domain` |

3. Deploy. `vercel.json` already sends unknown paths to `index.html` (so page addresses work on reload), proxies `/api`, the sitemap and robots file, and sets security headers.
4. Custom domain: add it in the project's Domains settings and create the DNS records shown. Then update `VITE_SITE_URL` (and redeploy) and the API's `FRONTEND_URL`.

Keep the same-origin setup (`/api/v1`). Calling the API on another domain would additionally require changes to the content security policy, `CORS_ORIGINS` and cookie settings; that arrangement is not tested.

### 6. Verify after deployment
- Sign in, reload the page (still signed in), sign out.
- Upload an image **and a large video**. Uploads pass through the website proxy, and hosting plans may limit request size.
- Search previews: request the home page and a campaign page as a crawler and confirm the page-specific title:
  `curl -A facebookexternalhit https://your.domain/campaigns/<slug>`.
  On Vercel the home page `/` may be served from the static file before the crawler rewrite applies; check it and adjust if needed.
- `https://your.domain/sitemap.xml` and `/robots.txt`.

## Option B: One server with Docker
1. Install Docker, point your domain at the server, open ports 80 and 443 only.
2. Follow the [Docker guide](docker-guide.md) with `PUBLIC_URL=https://your.domain`, `COOKIE_SECURE=true`, `TRUST_PROXY=2`.
3. Change the website port mapping to `127.0.0.1:8080:80` and add a TLS proxy. Example with Caddy:

```
your.domain {
  reverse_proxy 127.0.0.1:8080
}
```

4. Enable backups, copy them and the uploads off the server, and keep the system updated.

## Email (Brevo)
1. Create a Brevo account and an API key (SMTP & API → API keys). Verify the sender address or domain and add the SPF/DKIM records Brevo provides.
2. Set `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME`.
3. Restart. Admin → Settings should report email as configured.
4. Send real tests: contact form, password reset, a verified test donation with its receipt. Check spam folders.

## Google Maps (optional)
No API key is used. In Google Maps choose the location → Share → Embed a map, copy only the address inside `src="…"`, and paste it into Admin → Organization → Contact → *Google Maps embed address*. *Map link* takes an ordinary share link. Events have their own map link field. The content security policy allows Google map frames only.

## Cloudinary
Create an account and copy the cloud name, API key and API secret from the dashboard into the API's environment. No upload preset is needed: uploads are signed by the server into the folder named by `CLOUDINARY_FOLDER`. Private files are uploaded with `authenticated` delivery. Upload a test image, a library document and a payment screenshot; confirm the private ones cannot be opened without signing in. Sample files uploaded to local storage earlier are not moved automatically.

## Backups and restore
- Set `BACKUP_ENABLED=true`. The job runs once per UTC day at or after `BACKUP_HOUR_UTC` while the server is awake.
- Files are encrypted. With Cloudinary configured a copy is uploaded there. Without a persistent disk the local file is temporary.
- Monthly: Admin → Settings → System and backups, run a restore test and download a copy.
- Restore: `npm run restore -- <file> --verify`, then `npm run restore -- <file> --confirm=<database> [--drop]` with the same `DATA_ENCRYPTION_KEY`.
- Media is not inside the database backup.
- Also enable your database provider's own backups where available. Backups are **not** active until you turn them on and confirm a file exists.

## Common deployment errors
| Symptom | Cause and fix |
|---|---|
| API exits with `Invalid environment configuration` | A variable is missing or too short; the log names it |
| `Cloudinary credentials are required in production` | Set the three Cloudinary values, or `ALLOW_LOCAL_STORAGE=true` on a persistent disk |
| `Server selection timed out` | Atlas network access list, or a wrong or unencoded password in the address |
| `Request origin is not allowed` | `FRONTEND_URL` / `CORS_ORIGINS` does not match the browser address exactly |
| Signed out after every reload | Site not on HTTPS while cookies are secure, or `/api` is not proxied through the website address |
| `/api` requests return the web page or 404 | The host name placeholder in `vercel.json` was not replaced |
| Page reload shows 404 | The single-page rewrite to `index.html` is missing |
| Everyone hits "Too many requests" together | `TRUST_PROXY` is too low, so all visitors appear to be one address |
| Emails never arrive | Sender not verified, key wrong, or preview mode; see the failed-delivery notices and server log |
| Images vanish after a restart | Local storage on a host without a persistent disk |

## Upgrades and rollback
1. Take a backup. 2. Deploy to a test environment. 3. `npm ci`, `npm run db:indexes`. 4. Deploy the API, then the website. To roll back, redeploy the previous commit; restore the database only if data was changed incompatibly.

## Monitoring
Watch `/health` with an uptime service. Request logs (method, path, status, duration) go to standard output; query strings are omitted. Requests slower than `SLOW_REQUEST_MS` are logged as `Slow request` warnings. No external performance-monitoring service is connected. Review failed receipt emails on the dashboard.

## Go-live checklist
- [ ] Sample content removed; "demonstration content" switched off in Admin → Organization
- [ ] Real name, logo, contacts, registrations (only those you hold)
- [ ] UPI and bank details checked with a small real transfer
- [ ] 80G wording off unless you hold a valid approval
- [ ] Legal pages reviewed by a qualified person
- [ ] Receipt prefix and signature set
- [ ] Two-factor authentication on every staff account
- [ ] Email, storage and backup tested for real
- [ ] Search-engine listing switched on (Admin → Settings → Search and sharing)
- [ ] [Security checklist](security-checklist.md) completed
