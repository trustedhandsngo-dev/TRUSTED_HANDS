# Implementation checklist

Consolidated from Parts 1-4 and the two earlier requirement documents. No requirement has been removed. Precedence: Parts 1-4, then the
"Master Development Requirements", then the "Final Project Requirements". Where only an earlier document
asks for something, it is still included.

Status: `[ ]` not started, `[x]` built and tested here, `[~]` built, not testable here (reason in testing-guide.md).

## Conflicts and decisions
| # | Topic | Decision |
|---|---|---|
| 1 | Home page section order differs between documents | Sections are database records with order/visibility; default follows Part 1 (A-O), extra sections from earlier documents included |
| 2 | react-helmet-async vs React 19 | React 19 native document metadata (the "equivalent SEO solution") |
| 3 | express-validator / Zod, Nodemailer / Brevo | Zod on both sides; Brevo HTTP API |
| 4 | SEO for a Vite SPA | Backend renders meta/OG/JSON-LD HTML for crawlers; Vercel and nginx rewrite crawler requests to it |
| 5 | Cookies across Vercel and Render | `/api` is proxied through the frontend origin, so the refresh cookie is first-party |
| 6 | Public receipt URL vs donor privacy | Public page shows masked verification data; download needs a signed link, owner login or staff permission |
| 7 | Applicant status vs approved-only dashboard | Account made at application; unapproved applicants see status only |
| 8 | Donor accounts | Guest donation with reference + email lookup; signed-in users see donations matching their verified email |
| 9 | Newsletter had no collection | Added `subscribers` with consent, unsubscribe link and export |
| 10 | "Projects" for Project Manager | Projects are campaigns, with updates and reports |
| 11 | Verified donation needing correction | Audited reversal (Super Admin): receipt cancelled, totals recalculated; receipts can be cancelled and reissued |
| 12 | Monthly giving | Explained as a manual repeat donation; no automatic deduction |
| 13 | Raised totals | Always aggregated from verified donations; never a client-writable field |
| 14 | 80G / registration text | Off and empty by default; shown only when entered and enabled by a Super Admin |

Extra collections justified by the design: sessions, authTokens, subscribers, donationPackages, pages,
homeSections, emailLogs, backups, counters.

## 0. Foundation
- [x] Monorepo: frontend, backend, docs; ESLint; .gitignore; env examples
- [x] Config validation, logging, central errors, response envelope, pagination/search/sort helpers
- [x] MongoDB connection, indexes, transactions, health and readiness endpoints, graceful shutdown

## 1. Database models
- [x] users, roles, donations, receipts, campaigns, campaignCategories
- [x] volunteers, volunteerApplications, volunteerTasks, attendance, events, eventRegistrations
- [x] news, galleries, media, inquiries, libraryDocuments, organizationInfo, teamMembers, reports, settings, auditLogs
- [x] Supporting collections listed above

## 2. Authentication and permissions
- [x] Admin login, volunteer registration and login, logout, logout everywhere
- [x] Short access token, rotating hashed refresh sessions, reuse detection, secure cookies, CSRF guard
- [x] Email verification, forgot/reset password, forced password change, account status checks, lockout
- [x] TOTP two-factor with encrypted secret and hashed recovery codes; enforcement setting
- [x] Four roles, granular permissions, backend middleware, ownership checks
- [x] Last-Super-Admin protection, escalation prevention, one-time bootstrap script and recovery
- [x] Audit logging with secret redaction

## 3. Organization, branding and CMS
- [x] Name, logos, favicon, tagline, colours, description, contacts, address, hours, emergency contact, map, social, footer, copyright
- [x] Navigation menu management; SEO defaults; notification preferences; email status; security settings
- [x] UPI ID, QR, bank details, donation instructions, purposes, 80G display, receipt signature
- [x] Homepage sections (including testimonials, empty ones hidden): add, edit, delete, enable, reorder, headings, images, video, buttons, featured items, background, preview
- [x] Impact statistics (live or manual, demo label)
- [x] About: history, mission, vision, values, objectives, approach, areas, founder, structure, achievements, awards, registrations, certificates, annual reports
- [x] HR administrative/staff records (private)
- [x] Team members; legal pages (privacy, terms, donation, refund, volunteer guidelines, disclaimer); FAQ

## 4. Media
- [x] Local storage driver built and tested
- [~] Cloudinary driver: built, tested with mocks only; live upload not tested (no credentials)
- [x] Type, signature and size validation; private files with signed delivery; cleanup on failure
- [x] Media library: upload (multiple), search, filter, preview, alt, caption, replace, delete with usage check, reorder

## 5. Campaigns
- [x] CRUD, categories (20 defaults, safe delete), statuses, publish, feature, targets, dates
- [x] Cover, gallery, video, problem, objectives, impact, updates, volunteers, SEO
- [x] Listing: search, category filter, sort, pagination; detail: progress, share, related campaigns and news, donate
- [x] Verified totals aggregation; admin performance and linked donations

## 6. Donations
- [x] Form: campaign, packages and quantity, custom amount, purpose, occasion, message, anonymous, address, PAN, consent
- [x] UPI (ID, QR, copy) and bank details (copy); screenshot upload; reference ID; duplicate UTR protection
- [x] Admin: list, search, filters, sort, detail, private evidence, notes, verify, reject with reason, confirmations
- [x] Concurrency-safe verification, audited reversal, offline donations, donor search
- [x] Reference lookup and donor history

## 7. Receipts and email
- [x] Unique number, one active receipt per donation, snapshot, PDF with branding and signature
- [x] Download, resend, regenerate, cancel/reissue, public masked verification, history
- [~] Brevo delivery: built, preview mode tested; live delivery not tested (no API key)
- [x] Templates: donation submitted/verified/receipt/rejected/delivery failure; volunteer submitted/review/approved/rejected/task assigned/updated; event confirmation/update/cancel; inquiry confirmation/admin notice; account verify/reset
- [x] Delivery log; development preview mode that never reports "sent"

## 8. Volunteers
- [x] Landing page (why, opportunities, skills, working areas, benefits, stories, FAQ; text editable under Content > Pages); registration with photo and resume
- [x] Applications: search, filter, review, notes, approve, reject with reason, history
- [x] Profiles, activate/deactivate, availability, campaign assignment, export
- [x] Tasks: create, assign, link, due, location, statuses, proof, review
- [x] Attendance: mark, check in/out, audited edits, filters, export
- [x] Dashboard: profile, status, campaigns, tasks, events, attendance, history, announcements, certificates, donations

## 9. Events
- [x] CRUD, categories, publish, cancel, banner, gallery, speakers, capacity, deadline
- [x] Listing (upcoming/past), calendar, detail with map and seats, registration, confirmation
- [x] Duplicate and concurrent over-capacity protection
- [x] Registrations: search, filter, status, export, attendance; feedback form and publishing

## 10. News, gallery, library, contact
- [x] News: CRUD, categories, tags, drafts, scheduling, archive, safe content, related, SEO, pagination
- [x] Gallery: albums, categories, campaign/event albums, images and video, captions, order, publish, lightbox
- [x] Library: categories, upload, replace, visibility, download toggle, search, PDF preview, download
- [x] Contact: form, spam protection, map, inbox, assignment, notes, statuses, export
- [x] Admin-managed categories for news, gallery, library and events
- [x] Newsletter subscribe, unsubscribe, export

## 11. Admin dashboard
- [x] Layout, sidebar, top bar, breadcrumbs, profile menu, notifications, search, role-aware navigation, mobile
- [x] Overview metrics, date ranges, charts (donations over time, status amounts, campaigns, volunteers, events), recent activity
- [x] All modules in Part 3 section 3 with tables, filters, pagination, dialogs, toasts, loading, empty and error states
- [x] Reports: donation (all statuses), campaign, volunteer, attendance, event, registration, inquiry, monthly/yearly; CSV, Excel, PDF
- [x] Users, roles, security and session management, audit log filters, backup management, password confirmation on critical actions

## 12. SEO, performance, accessibility
- [x] Titles, descriptions, canonical, Open Graph, structured data, sitemap, robots, noindex on admin
- [x] Request timing/performance monitoring
- [x] Route splitting, lazy images, responsive images, indexes, projections, skeletons
- [x] Keyboard use, focus states, labels, accessible dialogs, contrast, reduced motion
- [x] Responsive at 360, 390, 768, 1024, 1440

## 13. Security
- [x] Helmet, CORS allowlist, rate limits, body limits, NoSQL injection and XSS protection, safe errors
- [x] CSV formula injection protection, private data projection, no payment secrets collected

## 14. Quality, delivery
- [x] Backend tests, frontend tests, end-to-end workflows A-E, security tests, lint, build, dependency audit
- [~] Dockerfiles, compose (development and production), .dockerignore, health checks, non-root: run with locally assembled substitute base images only, because official registries were blocked
- [x] Backup and restore scripts (tested, including restore into a new database)
- [~] vercel.json, render.yaml and the GitHub Actions workflow: written, never executed
- [x] Seed script with labelled demo content and original sample media
- [x] README, LICENSE guidance, ten documents in docs/, design analysis
- [x] Verified ngo-platform.zip (contents listed and secret scan in testing-guide.md)

## Folder structure
```
ngo-platform/
  backend/
    src/{config,controllers,middleware,models,routes,services,validators,utils,templates,jobs}
    src/app.js  src/server.js
    scripts/   tests/   Dockerfile  package.json  .env.example
  frontend/
    src/{app,components,layouts,pages/{public,auth,volunteer,admin},features,hooks,services,store,routes,utils,constants,styles}
    src/App.jsx  src/main.jsx
    tests/  public/  Dockerfile  nginx.conf  vercel.json  package.json  .env.example
  e2e/   docs/   .github/workflows/
  docker-compose.yml  docker-compose.dev.yml  render.yaml  .dockerignore  .gitignore  README.md  LICENSE
```

## Missing credentials and official content
| Item | Needed for | Until supplied |
|---|---|---|
| MongoDB Atlas URI | Production database | Local MongoDB 8.0 replica set for testing |
| Cloudinary cloud name, key, secret | Permanent media | Local-disk storage driver (development only) |
| Brevo API key and verified sender | Email delivery | Preview mode: logged, never reported as sent |
| Google Maps embed URL (optional key not needed) | Contact and event maps | Map link, or nothing until entered |
| GitHub, Vercel, Render accounts, domain | Deployment | Configuration files and guide only |
| JWT, encryption and setup secrets | Security | Generated by the operator; never committed |
| NGO name, logo, photos, address, contacts | Branding | Labelled sample content |
| UPI ID, QR, bank account | Real donations | Clearly invalid sample values |
| Registration, 12A, 80G, CSR-1, PAN documents | Legal display and receipts | Empty and switched off |
| Legal text reviewed by the organization | Policy pages | Marked as sample requiring review |

## Technical blockers in this build environment
| Blocker | Effect | Handling |
|---|---|---|
| Cloudinary, Brevo and Atlas unreachable | Live integrations cannot be tested | Adapters tested with mocks; reported as untested live |
| Container registries blocked | Official base images cannot be pulled | Build and run with locally assembled substitute images; stated in results |
| Stock photo sites blocked | No licensed photographs | Original generated sample artwork, replaceable in admin |
| No Vercel/Render access | No production deployment | Configuration and guide; not claimed as deployed |
| One reference page (Thaagam mobile URL) refused | Desktop page was read instead | Noted in design-analysis.md |
| Atlas free tier has no managed backups | Daily backups | Scheduled backup job to private storage; documented |
