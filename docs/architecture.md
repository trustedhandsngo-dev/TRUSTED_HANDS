# Architecture

## Overview

```
Browser
  │  HTTPS, one origin
  ▼
Website host (nginx in Docker, or Vercel)
  ├── static React build
  ├── /api, /sitemap.xml, /robots.txt ──► API (Node + Express)
  └── known crawlers on page addresses ─► API /api/v1/seo/render
                                             ├── MongoDB (replica set: Docker volume or Atlas)
                                             ├── File storage (Cloudinary, or local disk)
                                             └── Email (Brevo HTTP API, or saved previews)
```

The browser only ever talks to the website's own address. This keeps the refresh cookie first-party, avoids cross-origin configuration and means no API address or secret has to be built into the pages.

## Technology

| Layer | Choice |
|---|---|
| Frontend | React 19, Vite, React Router, Redux Toolkit (session and public settings), Axios, React Hook Form with Zod, Tailwind CSS, Motion, Recharts, Lucide icons, Sonner |
| Backend | Node.js 22 (ES modules), Express 5, Mongoose, Zod, JSON Web Tokens, Multer, Sharp, PDFKit, ExcelJS |
| Database | MongoDB 8 replica set (transactions) |
| Tests | Vitest, Supertest, React Testing Library, Playwright, ESLint |
| Delivery | Docker, Docker Compose, nginx, GitHub Actions, Render and Vercel configuration |

## Backend layout (`backend/src`)

| Folder | Responsibility |
|---|---|
| `config` | Validated environment, database connection and transactions, constants, permissions |
| `models` | Mongoose schemas and indexes (see [database-schema.md](database-schema.md)) |
| `routes` | One file per area: HTTP paths, validation, permission checks |
| `controllers` | Authentication, accounts, and the shared management (CRUD) router |
| `services` | Business rules: donations, receipts, events, volunteers, media, storage, email, reports, backups |
| `middleware` | Authentication, permissions, validation, rate limits, uploads, errors |
| `templates` | Email and receipt PDF layouts |
| `jobs` | Daily backup scheduler |
| `validators`, `utils` | Shared field rules, errors, paging, slugs, encryption, logging |

A request passes through: security headers and CORS → global rate limit and origin check → body parsing and unsafe-key rejection → route limit → authentication → permission → schema validation → service → JSON envelope. Errors are converted in one place.

## Frontend layout (`frontend/src`)

| Folder | Responsibility |
|---|---|
| `routes` | Public, volunteer and admin route tables; guards; the admin navigation table |
| `layouts` | Public, volunteer and admin shells |
| `pages` | One component per screen (`public`, `auth`, `volunteer`, `admin`) |
| `features` | Logic shared by screens: donation, events, volunteers, home sections, admin forms and tables |
| `components` | Reusable cards, form fields, tables, dialogs, feedback states |
| `services`, `hooks`, `store`, `utils`, `constants` | API client, data hooks, state, formatting and validation |

Screens are loaded on demand. `ADMIN_NAV` drives the sidebar, the routes and the screen-level permission check from one table; the server enforces the same permissions independently.

Long text fields use a small format rendered safely without HTML: blank lines separate paragraphs, `## ` starts a heading and `- ` starts a list item.

## Key designs

### Donations and receipts
1. The donor pays by UPI or bank transfer outside the website, then submits the reference and optional screenshot. Status is **Pending Verification**.
2. The server rejects unknown fields, calculates package prices, and keeps the normalised transaction reference unique.
3. A permitted administrator checks the bank or UPI statement and verifies. Status change, receipt number and receipt are written in **one transaction**, guarded by the current status, so two simultaneous clicks produce one receipt.
4. PDF and email follow the transaction. A delivery failure is reported and can be retried; it never undoes a verification.
5. Corrections are explicit and audited: reject (pending), reverse (verified, Super Admin), cancel and reissue a receipt.

Campaign totals and dashboard figures are aggregated from verified donations on every read. There is no stored "raised" value that a request could change.

### Events and capacity
Registration reserves a seat with a conditional update inside a transaction, and a unique index prevents the same email registering twice.

### Sessions
A 15-minute access token is held in memory. A rotating refresh token in an `httpOnly` cookie restores it. Only a hash is stored; reuse of an old token revokes that session family (with a 10-second allowance for two tabs refreshing together). Each request re-reads the account and session.

### Files
Uploads are checked by content signature, images are re-encoded (removing metadata), and each file has a purpose that decides whether it is public. Private files (payment proof, resumes, certificates, HR records, library documents) are served only through routes that check permission or ownership. A file in use cannot be deleted.

### Search engines
The site is a single-page application. Pages set their own title, description, canonical, Open Graph and structured data in the browser. Because many crawlers and link-preview bots do not run JavaScript, nginx (or Vercel) routes their user agents to `/api/v1/seo/render`, which returns the same information and text as static HTML. `sitemap.xml` and `robots.txt` are generated from published content. A server-rendered framework would be the alternative if organic search becomes critical.

### Configuration kept in the database
Organisation profile, branding, payment details, home page sections, menus, categories, legal pages and settings are edited in the admin area. Secrets exist only in server environment variables.

## Collections beyond the brief
`sessions`, `authTokens`, `subscribers`, `donationPackages`, `pages`, `homeSections`, `staffRecords`, `adminRecords`, `emailLogs`, `backups` and `counters` support requirements that the listed models did not cover.

## Limits of this design
- One API instance is assumed. Rate-limit counters are held in memory; several instances would need a shared store.
- Reports are generated on request, up to 20,000 rows each.
- The backup job writes to the API server's disk, with an off-site copy only when Cloudinary is configured.
- Email is sent during the request without a retry queue; every attempt is recorded in the `emaillogs` collection, and receipt delivery status is shown in the admin area (there is no screen for other email logs).
