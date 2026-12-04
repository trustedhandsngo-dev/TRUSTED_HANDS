# Testing guide

This file records what each suite covers, how to run it, the results of the last full run in the build environment, and what **could not** be tested.

## Prerequisites
- Node 22.13 or later
- MongoDB 8 running as a single-node replica set (transactions are required). The test runs use a separate database each, never your real one.
- For the browser tests, Playwright browsers must already be installed (`npx playwright install chromium` once, on your own machine).

## Suites and commands
| Suite | Where | Command | What it covers |
|---|---|---|---|
| Backend lint | `backend` | `npm run lint` | ESLint |
| Backend tests | `backend/tests` | `npm test` | auth, RBAC, donations and receipts, volunteers, events, content/CMS, operations (backup, reports, audit, sample removal), security (headers, rate limits, CSRF, injection, tokens), env validation |
| API documentation check | `backend` | `npm run docs:api -- --check` | fails when a route is undocumented or the generated document is stale |
| Frontend lint | `frontend` | `npx eslint .` | ESLint |
| Frontend tests | `frontend/tests` | `npm test` | utilities, API client, components, hooks, forms (donation, volunteer, login), route access, volunteer page |
| Frontend build | `frontend` | `npm run build` | production bundle |
| End-to-end | `e2e` | `npx playwright test` | real browser against a real API and database (about 8-9 minutes) |

End-to-end files: `a-donation` (workflow A, including rejection), `b-volunteer` (B), `c-event` (C), `d-cms` (D), `e-authorization` (E), `f-roundtrip` (every admin edit form saves without change), `g-admin-content`, `h-admin-operations`, `i-responsive` (360, 390, 768, 1024 and 1440 px; set `E2E_SCREENSHOTS=<dir>` to keep screenshots).
The end-to-end run builds the frontend, starts the API on port 5055 and the site on 4273, creates a random admin password and uses the database `ngo_platform_e2e`.

## Results of the last full run (build environment)
Dates: 2 December 2026. All suites ran against local MongoDB 8.0 (single-node replica set) on Linux, Node 22.

| Suite | Result |
|---|---|
| Backend lint | clean |
| Backend tests | 174 of 174 passed |
| API documentation check | passed (218 routes) |
| Frontend lint | clean |
| Frontend tests | 110 of 110 passed |
| Frontend production build | succeeded |
| End-to-end (Chromium) | 75 of 75 passed on the final code (8.4 minutes) |
| npm audit | 0 vulnerabilities in backend, frontend and e2e |

**Known intermittent failure:** in one earlier full end-to-end run (74 passed, 1 failed) the test "the volunteer dashboard fits every width" found the browser signed out partway through. It passed when run alone and in the next full run. The cause was not found; the refresh-token rotation has a 10-second grace window for concurrent refreshes, and the session code was reviewed without finding a defect. If it recurs, rerun that test and keep the trace in `e2e/results`.

## Docker
Run once earlier in this build, before the final feature additions, using locally assembled stand-in images for Node, nginx and MongoDB because the official registries were not reachable. Passed: image build, `compose up` with healthy services, admin creation, seeding, indexes, HTTP and security headers, only the web port published, non-root API, a browser smoke test through nginx (public pages, donation upload, admin login, verification, receipt PDF, 30 MB upload), restart persistence, backup and restore into a new database, refusal of unauthenticated database access.
Not repeated after the last code changes, and never run with the official base images. Run `docker compose build && docker compose up -d` on your machine and follow `docker-guide.md`.

## Could not be tested here
- Live Cloudinary upload and delivery (no credentials). The adapter is tested with mocks.
- Live Brevo email delivery (no API key). Preview mode, templates and the delivery log are tested; nothing is claimed as sent.
- MongoDB Atlas, Vercel, Render and any real domain. `vercel.json` and `render.yaml` were written but never deployed; crawler handling for the home page on Vercel is unverified.
- The GitHub Actions workflow (`.github/workflows/ci.yml`) was never executed; its commands were run by hand.
- Docker with official base images (see above).
- Real UPI or bank payments: the system never touches payment rails; verification is manual by design.
- Browsers other than Chromium; real phones.
- Load and penetration testing; no malware scanning of uploads.

## Dependency audit
`npm audit` reported 0 vulnerabilities for backend, frontend and e2e at the time of the last run (the backend pins `uuid` through `overrides` to clear an advisory in a dependency of the Excel library).
