# NGO Platform

A website and management system for a non-profit organisation: public site, donations verified by hand (UPI and bank transfer), receipts, campaigns, volunteers, events, news, gallery, digital library, and a role-based admin dashboard.

All organisation details are editable. The included demonstration content is clearly labelled as sample content, and its payment details cannot receive money.

## Features

**Public website**
- Home page built from reorderable sections; About, team, legal pages and FAQ
- Campaigns with search, categories, sorting, progress from verified donations, packages, updates and sharing
- Donation form: custom amount or packages, occasions, anonymous option, UPI ID/QR or bank details, payment proof, status lookup, receipt verification
- Volunteer information, application and sign-in
- Events with calendar, capacity-safe registration and feedback; news; photo and video gallery; digital library; contact form; newsletter
- Responsive layouts, keyboard access, page metadata, structured data, sitemap and crawler previews

**Volunteer dashboard:** application status, profile, tasks with proof, events, attendance, history, announcements, certificates, own donations, account security

**Admin dashboard**
- Overview with date ranges and charts, notifications, global search
- Donations: verify, reject, reverse, offline entries, donors; numbered PDF receipts
- Campaigns, categories, packages; volunteers, applications, tasks, attendance; events and registrations
- Homepage, organisation, About, team, pages, news, gallery, media library, digital library
- Inquiries, subscribers, private staff and administrative records
- Reports exported as CSV, Excel and PDF
- Users, roles and permissions, settings, two-factor authentication, audit log, encrypted backups

**Not included by design:** payment gateways (Razorpay, PayPal, cards), automatic recurring collection, membership, internship and AI features.

## Technology
React 19, Vite, React Router, Redux Toolkit, Axios, React Hook Form, Zod, Tailwind CSS, Motion, Recharts · Node.js 22, Express 5, MongoDB with Mongoose · Cloudinary and Brevo integrations · Vitest, Supertest, React Testing Library, Playwright, ESLint · Docker, nginx, GitHub Actions

## Folder structure
```
ngo-platform/
  backend/      API: src/ (config, models, routes, controllers, services, middleware, templates, jobs),
                scripts/, seed/, seed-assets/, tests/, Dockerfile
  frontend/     Website: src/ (pages, features, components, layouts, routes, services, store),
                tests/, nginx.conf, vercel.json, Dockerfile
  e2e/          Browser tests
  docker/       Database start-up scripts for Compose
  docs/         Documentation
  docker-compose.yml, docker-compose.dev.yml, render.yaml, .github/workflows/ci.yml
```

## Prerequisites
- Node.js 22.13+ and npm
- MongoDB 8 as a replica set, or MongoDB Atlas
- Docker with Compose v2 (only for the container route)

## Quick start with Docker
```bash
cp .env.example .env          # set MONGO_USER, MONGO_PASSWORD and three secrets
docker compose up -d --build --wait
docker compose exec backend npm run create-admin -- --email=you@example.org --name="Your Name"
# optional demonstration content on an empty trial installation:
docker compose exec backend npm run seed -- --activity --force
```
Website http://localhost:8080 · Admin http://localhost:8080/admin/login · Details: [Docker guide](docs/docker-guide.md)

## Local development

**Database:** start MongoDB with a replica set (once: `rs.initiate()`).
```bash
mongod --dbpath ./mongo-data --replSet rs0
mongosh --eval "rs.initiate()"
```

**Backend** (http://localhost:5000)
```bash
cd backend
npm ci
cp .env.example .env          # set JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, DATA_ENCRYPTION_KEY
npm run seed -- --activity    # optional demonstration content
npm run create-admin -- --email=you@example.org --name="Your Name"
npm run dev
```

**Frontend** (http://localhost:5173)
```bash
cd frontend
npm ci
cp .env.example .env
npm run dev
```

**Admin setup:** `create-admin` prints a one-time password that must be changed at first sign-in. There is no default password. See the [setup guide](docs/setup-guide.md) for the web setup screen and account recovery.

## Environment
Copy the `.env.example` files; never commit real values. Without Cloudinary, files are stored on local disk. Without Brevo, **no email is delivered** (previews are saved). All variables: [environment-variables.md](docs/environment-variables.md).

## Testing
```bash
cd backend  && npm run lint && npm test
cd frontend && npm run lint && npm test && npm run build
cd e2e      && npm ci && npx playwright install chromium && npm test
```
MongoDB must be running. Browser tests erase and use only a database ending in `_e2e`. See the [testing guide](docs/testing-guide.md) for coverage, latest results and what has not been tested.

## Deployment
Vercel (website) + Render (API) + MongoDB Atlas, or one server with Docker: [deployment guide](docs/deployment-guide.md). **No deployment has been performed, and live Cloudinary, Brevo and Atlas connections have not been tested.**

## Documentation
| | |
|---|---|
| [Architecture](docs/architecture.md) | [Database schema](docs/database-schema.md) |
| [API](docs/api-documentation.md) | [Setup](docs/setup-guide.md) |
| [Deployment](docs/deployment-guide.md) | [Docker](docs/docker-guide.md) |
| [Security checklist](docs/security-checklist.md) | [Testing](docs/testing-guide.md) |
| [Administrator guide](docs/admin-guide.md) | [Environment variables](docs/environment-variables.md) |
| [Implementation checklist](docs/implementation-checklist.md) | [Design analysis](docs/design-analysis.md) |

## Before real use
Replace sample content, enter your own verified details, have legal text reviewed, configure email and storage, enable backups and work through the go-live checklist in the deployment guide. The software does not make an organisation compliant with tax, donation or data-protection law.

## Licence
No licence has been chosen; see [LICENSE](LICENSE).
