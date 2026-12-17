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


## Authentication and account

Sign-in, sessions, password and email links, two-factor authentication.

| Method and path | Access | Purpose |
|---|---|---|
| `GET /auth/setup-status` | Public | Whether first-time Super Admin setup is available. |
| `POST /auth/setup` | Public | Create the first Super Admin using `ADMIN_SETUP_SECRET`. Disabled once a Super Admin exists. Limit: 10 per 15 min per IP and email (failures only). |
| `POST /auth/login` | Public | Sign in. Returns an access token and sets the refresh cookie, or returns a two-factor `challenge`. Limit: 10 per 15 min per IP and email (failures only). |
| `POST /auth/2fa/verify` | Public | Finish a two-factor sign-in with an authenticator or recovery code. Limit: 30 per 15 min (failures only). |
| `POST /auth/refresh` | Public | Rotate the refresh cookie and issue a new access token. Needs `X-Requested-With: XMLHttpRequest`. |
| `POST /auth/logout` | Public | End the current session. Needs `X-Requested-With: XMLHttpRequest`. |
| `POST /auth/forgot-password` | Public | Email a reset link. The answer is the same whether or not the account exists. Limit: 5 per 15 min. |
| `POST /auth/reset-password` | Public | Set a new password with an emailed token. Limit: 30 per 15 min (failures only). |
| `POST /auth/verify-email` | Public | Confirm an email address with an emailed token. Limit: 30 per 15 min (failures only). |
| `GET /auth/me` | Signed in | The signed-in account, its role and permissions. |
| `PATCH /auth/me` | Signed in | Update own name, phone and notification preferences. |
| `POST /auth/logout-all` | Signed in | End every session of this account. |
| `POST /auth/change-password` | Signed in | Change own password. Other sessions end. Limit: 30 per 15 min (failures only). |
| `POST /auth/resend-verification` | Signed in | Send the email-confirmation link again. Limit: 5 per 15 min. |
| `POST /auth/2fa/setup` | Signed in | Start two-factor setup; returns the secret and QR code. Limit: 30 per 15 min (failures only). |
| `POST /auth/2fa/enable` | Signed in | Confirm the first code; returns one-time recovery codes. Limit: 30 per 15 min (failures only). |
| `POST /auth/2fa/disable` | Signed in | Turn two-factor off (password and code required). Limit: 30 per 15 min (failures only). |
| `POST /auth/2fa/recovery-codes` | Signed in | Replace the recovery codes. Limit: 30 per 15 min (failures only). |
| `GET /auth/sessions` | Signed in | List active sessions. |
| `DELETE /auth/sessions/:id` | Signed in | Revoke one session. |

**Request bodies** (`*` = required; fields not listed are rejected)

- `POST /auth/setup`: `setupSecret`\* text (max 200); `name`\* text (max 120); `email`\* email; `password`\* text (min 10, max 72)
- `POST /auth/login`: `email`\* email; `password`\* text (max 200); `portal`\* `admin`, `volunteer`
- `POST /auth/2fa/verify`: `challenge`\* text (max 1000); `code`\* text (min 6, max 20)
- `POST /auth/forgot-password`: `email`\* email
- `POST /auth/reset-password`: `token`\* text (max 200); `password`\* text (min 10, max 72)
- `POST /auth/verify-email`: `token`\* text (max 200)
- `PATCH /auth/me`: `name` text (max 120); `phone` text; `notifications` object { inquiries, donations, volunteers }
- `POST /auth/change-password`: `currentPassword`\* text (max 200); `password`\* text (min 10, max 72)
- `POST /auth/2fa/setup`: `password`\* text (max 200)
- `POST /auth/2fa/enable`: `code`\* text (min 6, max 20)
- `POST /auth/2fa/disable`: `password`\* text (max 200); `code`\* text (min 6, max 20)
- `POST /auth/2fa/recovery-codes`: `password`\* text (max 200); `code`\* text (min 6, max 20)

## Administrator accounts

Super Admin only, except the assignee list.

| Method and path | Access | Purpose |
|---|---|---|
| `GET /users/assignees` | Staff: `inquiries.manage` or `users.manage` | Names of active administrators, for assigning inquiries. |
| `GET /users` | Staff: `users.manage` | List administrator accounts. |
| `GET /users/:id` | Staff: `users.manage` | One account. |
| `POST /users` | Staff: `users.manage` | Create an administrator and email a set-password link. `confirmPassword` is your own password, required for sensitive changes. |
| `PATCH /users/:id` | Staff: `users.manage` | Change name, phone, role or status. The last active Super Admin is protected. |
| `POST /users/:id/reset` | Staff: `users.manage` | Send a password reset, optionally clearing two-factor. |

**Request bodies** (`*` = required; fields not listed are rejected)

- `POST /users`: `name`\* text (max 120); `email`\* email; `phone` text; `role`\* text; `confirmPassword` text (max 200)
- `PATCH /users/:id`: `name` text (max 120); `phone` text; `role` text; `status` `active`, `inactive`; `confirmPassword` text (max 200)
- `POST /users/:id/reset`: `resetTwoFactor` boolean; `confirmPassword` text (max 200)

## Roles

Permission sets for administrator accounts.

| Method and path | Access | Purpose |
|---|---|---|
| `GET /roles` | Staff: `roles.manage` or `users.manage` | List roles and the permission catalogue. |
| `POST /roles` | Staff: `roles.manage` or `users.manage`; and `roles.manage` | Create a role. Reserved permissions cannot be granted. |
| `PATCH /roles/:id` | Staff: `roles.manage` or `users.manage`; and `roles.manage` | Edit a role. |
| `DELETE /roles/:id` | Staff: `roles.manage` or `users.manage`; and `roles.manage` | Delete an unused custom role. |

**Request bodies** (`*` = required; fields not listed are rejected)

- `POST /roles`: `name`\* text (min 2, max 60); `description` text (max 300); `permissions`\* list of text (max 60)
- `PATCH /roles/:id`: `name` text (min 2, max 60); `description` text (max 300); `permissions` list of text (max 60)

## Organisation profile

Name, branding, contacts, About content, payment, receipt and tax settings.

| Method and path | Access | Purpose |
|---|---|---|
| `GET /organization` | Public | Public organisation profile. Payment and receipt settings are excluded. |
| `GET /organization/manage` | Staff: `organization.manage` or `finance.settings` | Full profile. Finance settings appear only with `finance.settings`. |
| `PATCH /organization/manage` | Staff: `organization.manage` or `finance.settings` | Update the profile. `donation`, `receipt` and `tax` additionally require `finance.settings`. |

**Request bodies** (`*` = required; fields not listed are rejected)

- `PATCH /organization/manage`: `name` text (min 2, max 150); `websiteName` text (max 150); `tagline` text (max 250); `description` text (max 600); `introduction` text (max 5000); `history` text (max 8000); `mission` text (max 2000); `vision` text (max 2000); `values` list of object { title, description }; `objectives` list of text (max 600); `approach` text (max 5000); `areasOfWork` list of object { title, description }; `founder` object { name, designation, message, biography, photo }; `structure` list of object { title, description }; `achievements` list of object { title, description, year }; `awards` list of object { title, description, year, image }; `registrations` list of object { label, number, notes, document, visible }; `photos` list of text; `address` text (max 500); `phone` text (max 30); `email` email; `emergencyContact` text (max 60); `officeHours` text (max 200); `mapEmbedUrl` text (max 1000); `mapLink` text (max 1000); `social` object { facebook, instagram, x, youtube, linkedin, whatsapp }; `logo` string; `footerLogo` string; `favicon` string; `colors` object { primary, secondary, accent }; `footerText` text (max 800); `copyrightText` text (max 250); `isSample` boolean; `donation` object { upiId, upiName, upiQr, bank, instructions, minimumAmount, suggestedAmounts }; `tax` object { enabled80G, statement, approvalNumber }; `receipt` object { prefix, signatoryName, signatoryTitle, signature, footerNote }

## Home page sections

Ordered, switchable blocks that make up the home page.

| Method and path | Access | Purpose |
|---|---|---|
| `GET /home` | Public | Enabled home page sections with their live content. |
| `GET /home/manage/:id/preview` | Staff: `content.manage` | Preview one section, enabled or not. |
| `GET /home/manage` | Staff: `content.manage` | List home sections. Supports the common list parameters. |
| `PUT /home/manage/order` | Staff: `content.manage` | Save the display order of home sections. |
| `GET /home/manage/:id` | Staff: `content.manage` | One record from home sections. |
| `POST /home/manage` | Staff: `content.manage` | Add to home sections. |
| `PATCH /home/manage/:id` | Staff: `content.manage` | Change one record in home sections. Send only the fields that change. |
| `DELETE /home/manage/:id` | Staff: `content.manage` | Remove one record from home sections. |

**Request bodies** (`*` = required; fields not listed are rejected)

- `PUT /home/manage/order`: `ids`\* list of text
- `POST /home/manage`: `type`\* one of 23 listed values; `eyebrow` text (max 100); `title` text (max 200); `description` text (max 1500); `image` string; `video` string; `buttons` list of object { label, url, style }; `items` list of object { title, description, value, url, image }; `reels` list of object { title, video, cover, url }; `reviewsUrl` text (max 1000); `reviewWriteUrl` text (max 1000); `rating` number; `reviewCount` whole number; `featured` list of text; `limit` whole number; `sortBy` `recent`, `top`; `background` `paper`, `white`, `tint`, `dark`; `enabled` boolean; `displayOrder` whole number
- `PATCH /home/manage/:id`: `type` one of 23 listed values; `eyebrow` text (max 100); `title` text (max 200); `description` text (max 1500); `image` string; `video` string; `buttons` list of object { label, url, style }; `items` list of object { title, description, value, url, image }; `reels` list of object { title, video, cover, url }; `reviewsUrl` text (max 1000); `reviewWriteUrl` text (max 1000); `rating` number; `reviewCount` whole number; `featured` list of text; `limit` whole number; `sortBy` `recent`, `top`; `background` `paper`, `white`, `tint`, `dark`; `enabled` boolean; `displayOrder` whole number

## Campaigns

Raised totals are always calculated from verified donations.

| Method and path | Access | Purpose |
|---|---|---|
| `GET /campaigns` | Public | Public list. `search`, `category` (slug), `status`, `sort` = featured, newest, ending, target or funded; `limit` up to 48. |
| `GET /campaigns/options` | Public | Campaigns currently accepting donations, for form menus. |
| `GET /campaigns/manage/:id/performance` | Staff: `campaigns.view` | Totals, monthly trend, recent donations and volunteers. Donor details need `donations.view`. |
| `GET /campaigns/manage/volunteer-options` | Staff: `campaigns.manage` or `volunteers.manage` | Active volunteers for assignment. |
| `PUT /campaigns/manage/:id/volunteers` | Staff: `campaigns.manage` or `volunteers.manage` | Replace the volunteers assigned to a campaign. |
| `GET /campaigns/manage` | Staff: `campaigns.view` | List campaigns. Supports the common list parameters and `status`, `category`, `featured`. |
| `GET /campaigns/manage/:id` | Staff: `campaigns.view` | One record from campaigns. |
| `POST /campaigns/manage` | Staff: `campaigns.view`; and `campaigns.manage` | Add to campaigns. |
| `PATCH /campaigns/manage/:id` | Staff: `campaigns.view`; and `campaigns.manage` | Change one record in campaigns. Send only the fields that change. |
| `DELETE /campaigns/manage/:id` | Staff: `campaigns.view`; and `campaigns.manage` | Remove one record from campaigns. |
| `GET /campaigns/:slug` | Public | Public detail with progress, packages, related campaigns and news. |

**Request bodies** (`*` = required; fields not listed are rejected)

- `PUT /campaigns/manage/:id/volunteers`: `ids`\* list of text
- `POST /campaigns/manage`: `title`\* text (min 3, max 180); `slug` text (max 100); `category`\* text; `shortDescription`\* text (min 10, max 500); `fullDescription` text (max 30000); `problemStatement` text (max 5000); `coverImage` string; `galleryImages` list of text; `videos` list of text; `targetAmount`\* number; `startDate` value; `endDate` value; `status` `Draft`, `Published`, `Paused`, `Completed`, `Archived`; `featured` boolean; `objectives` list of text (max 600); `impactInformation` list of object { amount, description }; `updates` list of object { title, body, date, image }; `beneficiaries` whole number; `seoTitle` text (max 180); `seoDescription` text (max 320)
- `PATCH /campaigns/manage/:id`: `title` text (min 3, max 180); `slug` text (max 100); `category` text; `shortDescription` text (min 10, max 500); `fullDescription` text (max 30000); `problemStatement` text (max 5000); `coverImage` string; `galleryImages` list of text; `videos` list of text; `targetAmount` number; `startDate` value; `endDate` value; `status` `Draft`, `Published`, `Paused`, `Completed`, `Archived`; `featured` boolean; `objectives` list of text (max 600); `impactInformation` list of object { amount, description }; `updates` list of object { title, body, date, image }; `beneficiaries` whole number; `seoTitle` text (max 180); `seoDescription` text (max 320)

## Campaign categories

| Method and path | Access | Purpose |
|---|---|---|
| `GET /categories` | Public | Active categories with campaign counts. |
| `GET /categories/manage` | Staff: `campaigns.view` | List campaign categories. Supports the common list parameters and `active`. |
| `PUT /categories/manage/order` | Staff: `campaigns.view`; and `campaigns.manage` | Save the display order of campaign categories. |
| `GET /categories/manage/:id` | Staff: `campaigns.view` | One record from campaign categories. |
| `POST /categories/manage` | Staff: `campaigns.view`; and `campaigns.manage` | Add to campaign categories. |
| `PATCH /categories/manage/:id` | Staff: `campaigns.view`; and `campaigns.manage` | Change one record in campaign categories. Send only the fields that change. |
| `DELETE /categories/manage/:id` | Staff: `campaigns.view`; and `campaigns.manage` | Delete a category. If campaigns use it, pass `?reassignTo=<categoryId>`. |

**Request bodies** (`*` = required; fields not listed are rejected)

- `PUT /categories/manage/order`: `ids`\* list of text
- `POST /categories/manage`: `name`\* text (min 2, max 80); `slug` text (max 100); `description` text (max 600); `image` string; `active` boolean; `displayOrder` whole number
- `PATCH /categories/manage/:id`: `name` text (min 2, max 80); `slug` text (max 100); `description` text (max 600); `image` string; `active` boolean; `displayOrder` whole number

## Donation packages

Fixed-price giving options. The server calculates the price.

| Method and path | Access | Purpose |
|---|---|---|
| `GET /packages` | Public | Active packages; `campaign` narrows to one campaign plus general packages. |
| `GET /packages/manage` | Staff: `campaigns.view` | List donation packages. Supports the common list parameters and `active`, `campaign`, `occasion`. |
| `PUT /packages/manage/order` | Staff: `campaigns.view`; and `campaigns.manage` | Save the display order of donation packages. |
| `GET /packages/manage/:id` | Staff: `campaigns.view` | One record from donation packages. |
| `POST /packages/manage` | Staff: `campaigns.view`; and `campaigns.manage` | Add to donation packages. |
| `PATCH /packages/manage/:id` | Staff: `campaigns.view`; and `campaigns.manage` | Change one record in donation packages. Send only the fields that change. |
| `DELETE /packages/manage/:id` | Staff: `campaigns.view`; and `campaigns.manage` | Remove one record from donation packages. |

**Request bodies** (`*` = required; fields not listed are rejected)

- `PUT /packages/manage/order`: `ids`\* list of text
- `POST /packages/manage`: `name`\* text (max 150); `description` text (max 600); `unitAmount`\* number; `unitLabel` text (max 40); `allowQuantity` boolean; `campaign` string; `occasion` `Birthday`, `Anniversary`, `Wedding`, `Graduation`, `Memorial`, `Other`; `image` string; `active` boolean; `displayOrder` whole number
- `PATCH /packages/manage/:id`: `name` text (max 150); `description` text (max 600); `unitAmount` number; `unitLabel` text (max 40); `allowQuantity` boolean; `campaign` string; `occasion` `Birthday`, `Anniversary`, `Wedding`, `Graduation`, `Memorial`, `Other`; `image` string; `active` boolean; `displayOrder` whole number

## Donations

Manual UPI and bank-transfer verification. No payment gateway.

| Method and path | Access | Purpose |
|---|---|---|
| `GET /donations/payment-details` | Public | UPI ID, QR, bank details, instructions, purposes and minimum amount. |
| `POST /donations` | Public (sign-in optional) | Submit a payment for verification. Unknown fields are rejected; status is always Pending Verification; a package price is calculated by the server; a transaction reference can be used once. `website` is a spam trap and must be empty. Multipart: `screenshot` (required proof) and an optional `photo` (image) that is kept only when `isAnonymous` is false. Limit: 20 per 60 min. Multipart files: `screenshot`, `photo`. |
| `POST /donations/lookup` | Public | Donor status check by reference and email. Returns a short-lived receipt link once verified. Limit: 15 per 15 min. |
| `GET /donations/mine` | Signed in | Donations matching the signed-in account’s verified email. |
| `GET /donations/manage` | Staff: `donations.view` | List with `status`, `campaign`, `paymentMethod`, `source`, `min`, `max`; `meta.totals` summarises by status. |
| `GET /donations/manage/donors` | Staff: `donations.view` | Donors grouped by email, with verified totals. |
| `POST /donations/manage/offline` | Staff: `donations.manage` | Record an offline donation. `verifyNow` also needs `donations.verify`. Multipart files: `screenshot`. |
| `GET /donations/manage/:id` | Staff: `donations.view` | Detail with evidence, notes and receipt history. |
| `DELETE /donations/manage/:id/photo` | Staff: `donations.manage` or `donations.verify` | Remove the donor's public photo without rejecting the donation. |
| `GET /donations/manage/:id/pan` | Staff: `donations.verify` | Decrypt the donor PAN. Every view is audited. |
| `POST /donations/manage/:id/verify` | Staff: `donations.verify` | Verify a pending donation and issue its receipt in one transaction. |
| `POST /donations/manage/:id/reject` | Staff: `donations.verify` | Reject with a reason the donor receives. |
| `POST /donations/manage/:id/reverse` | Staff: `donations.reverse` | Undo a verification: cancels the receipt and recalculates totals. |
| `POST /donations/manage/:id/notes` | Staff: `donations.manage` or `donations.verify` | Add an internal note. |

**Request bodies** (`*` = required; fields not listed are rejected)

- `POST /donations`: `donorName`\* text (min 2, max 120); `address` text (max 500); `pan` text; `amount`\* number; `campaign` string; `donationPurpose`\* text (max 150); `paymentMethod`\* `UPI`, `Bank Transfer`; `transactionReference`\* text (min 6, max 60); `transactionDate`\* value; `donorMessage` text (max 1000); `isAnonymous` boolean; `occasionType` `Birthday`, `Anniversary`, `Wedding`, `Graduation`, `Memorial`, `Other`; `honoree` text (max 120); `occasionDate` value; `donorEmail`\* email; `donorPhone`\* text; `packageId` text; `quantity` whole number; `consent`\* `true`; `website` text
- `POST /donations/lookup`: `reference`\* text (max 40); `email`\* email
- `POST /donations/manage/offline`: `donorName`\* text (min 2, max 120); `address` text (max 500); `pan` text; `amount`\* number; `campaign` string; `donationPurpose`\* text (max 150); `paymentMethod`\* `UPI`, `Bank Transfer`; `transactionReference`\* text (min 6, max 60); `transactionDate`\* value; `donorMessage` text (max 1000); `isAnonymous` boolean; `occasionType` `Birthday`, `Anniversary`, `Wedding`, `Graduation`, `Memorial`, `Other`; `honoree` text (max 120); `occasionDate` value; `donorEmail` email; `donorPhone` text; `verifyNow` boolean
- `POST /donations/manage/:id/verify`: `confirm`\* `true`; `note` text (max 2000)
- `POST /donations/manage/:id/reject`: `confirm`\* `true`; `reason`\* text (min 5, max 600); `note` text (max 2000)
- `POST /donations/manage/:id/reverse`: `confirm`\* `true`; `reason`\* text (min 10, max 600)
- `POST /donations/manage/:id/notes`: `note`\* text (max 2000)

## Receipts

One active receipt per verified donation.

| Method and path | Access | Purpose |
|---|---|---|
| `GET /receipts/verify/:number` | Public | Public authenticity check with a masked donor name. Limit: 40 per 15 min. |
| `GET /receipts/manage` | Staff: `receipts.view` | List with `active`, `emailStatus`. |
| `GET /receipts/manage/:id` | Staff: `receipts.view` | Receipt with snapshot and history. |
| `POST /receipts/manage/reissue` | Staff: `receipts.manage` | Issue a new receipt after the previous one was cancelled. |
| `POST /receipts/manage/:id/regenerate` | Staff: `receipts.manage` | Rebuild the PDF from the stored snapshot. |
| `POST /receipts/manage/:id/resend` | Staff: `receipts.manage` | Email the receipt again; the response states whether it was sent, previewed or failed. |
| `POST /receipts/manage/:id/cancel` | Staff: `receipts.manage` | Cancel an active receipt with a reason. |
| `GET /receipts/:id/download` | Public (sign-in optional) | PDF. Allowed for staff with `receipts.view`, the verified-email owner, or a signed `token`. Limit: 60 per 15 min. |

**Request bodies** (`*` = required; fields not listed are rejected)

- `POST /receipts/manage/reissue`: `donationId`\* text
- `POST /receipts/manage/:id/cancel`: `confirm`\* `true`; `reason`\* text (min 10, max 600)

## Volunteers

Apart from `GET /me` (which reports application status), `/me` routes require an approved, active volunteer account.

| Method and path | Access | Purpose |
|---|---|---|
| `GET /volunteers/me` | Signed-in volunteer | Application status; once approved and active, also own profile, tasks, attendance, registrations, certificates and announcements. |
| `PATCH /volunteers/me` | Approved volunteer | Update own profile. |
| `POST /volunteers/me/photo` | Approved volunteer | Replace own photo. Limit: 20 per 15 min. Multipart files: `file`. |
| `POST /volunteers/me/resume` | Approved volunteer | Replace own resume (PDF or DOCX). Limit: 20 per 15 min. Multipart files: `file`. |
| `POST /volunteers/me/tasks/:id/start` | Approved volunteer | Mark an assigned task in progress. |
| `POST /volunteers/me/tasks/:id/submit` | Approved volunteer | Submit work with notes and optional proof. Multipart files: `proof`. |
| `GET /volunteers/manage` | Staff: `volunteers.view` | List with `status`, `skill`, `campaign`, `availability`. |
| `GET /volunteers/manage/options` | Staff: `tasks.manage` or `attendance.manage` or `volunteers.view` | Active volunteer names for menus. |
| `GET /volunteers/manage/:id` | Staff: `volunteers.view` | Profile with tasks, attendance and registrations. |
| `PATCH /volunteers/manage/:id` | Staff: `volunteers.manage` | Update a profile, status or assigned campaigns. |
| `POST /volunteers/manage/:id/certificates` | Staff: `volunteers.manage` | Upload a certificate. Multipart files: `file`. |
| `DELETE /volunteers/manage/:id/certificates/:certificateId` | Staff: `volunteers.manage` | Remove a certificate. |

**Request bodies** (`*` = required; fields not listed are rejected)

- `PATCH /volunteers/me`: `fullName` text (min 2, max 120); `phone` text; `dateOfBirth` value; `address` text (max 500); `city` text (min 2, max 100); `education` text (max 300); `skills` list of text (max 80); `interests` list of text (max 80); `workingArea` text (max 150); `availability` text (max 150); `experience` text (max 3000); `emergencyContact` object { name, phone }
- `POST /volunteers/me/tasks/:id/submit`: `notes`\* text (min 5, max 3000)
- `PATCH /volunteers/manage/:id`: `fullName` text (min 2, max 120); `phone` text; `dateOfBirth` value; `address` text (max 500); `city` text (min 2, max 100); `education` text (max 300); `skills` list of text (max 80); `interests` list of text (max 80); `workingArea` text (max 150); `availability` text (max 150); `experience` text (max 3000); `emergencyContact` object { name, phone }; `status` `Active`, `Inactive`; `assignedCampaigns` list of text
- `POST /volunteers/manage/:id/certificates`: `title`\* text (max 180)

## Volunteer applications

| Method and path | Access | Purpose |
|---|---|---|
| `POST /volunteer-applications` | Public (sign-in optional) | Apply (multipart). `skills` and `interests` are JSON arrays. At least one skill. `password` creates the account. Limit: 10 per 60 min. Multipart files: `resume`, `photo`. |
| `GET /volunteer-applications/mine` | Signed in | Own applications and their history. |
| `POST /volunteer-applications/mine/reply` | Signed in | Answer a request for more information. Limit: 10 per 15 min. |
| `GET /volunteer-applications/manage` | Staff: `applications.view` | List with `status`, `skill` and date range. |
| `GET /volunteer-applications/manage/:id` | Staff: `applications.view` | Application detail. |
| `POST /volunteer-applications/manage/:id/status` | Staff: `applications.review` | Move to Under Review, Approved or Rejected (reason required to reject). Approval activates the volunteer dashboard. |
| `POST /volunteer-applications/manage/:id/notes` | Staff: `applications.review` | Add an internal note. |
| `POST /volunteer-applications/manage/:id/request-info` | Staff: `applications.review` | Ask the applicant a question by email. |

**Request bodies** (`*` = required; fields not listed are rejected)

- `POST /volunteer-applications`: `fullName`\* text (min 2, max 120); `phone`\* text; `dateOfBirth` value; `address` text (max 500); `city`\* text (min 2, max 100); `education` text (max 300); `skills` list of text (max 80); `interests` list of text (max 80); `workingArea` text (max 150); `availability` text (max 150); `experience` text (max 3000); `emergencyContact` object { name, phone }; `email`\* email; `motivation`\* text (min 20, max 3000); `password` text (min 10, max 72); `terms`\* `true`; `website` text
- `POST /volunteer-applications/mine/reply`: `message`\* text (min 5, max 1000)
- `POST /volunteer-applications/manage/:id/status`: `status`\* `Under Review`, `Approved`, `Rejected`; `reason` text (max 1000); `note` text (max 2000)
- `POST /volunteer-applications/manage/:id/notes`: `note`\* text (max 2000)
- `POST /volunteer-applications/manage/:id/request-info`: `message`\* text (min 5, max 1000)

## Volunteer tasks

| Method and path | Access | Purpose |
|---|---|---|
| `GET /volunteer-tasks/manage` | Staff: `tasks.view` | List volunteer tasks. Supports the common list parameters. |
| `GET /volunteer-tasks/manage/:id` | Staff: `tasks.view` | One record from volunteer tasks. |
| `POST /volunteer-tasks/manage` | Staff: `tasks.view`; and `tasks.manage` | Add to volunteer tasks. |
| `PATCH /volunteer-tasks/manage/:id` | Staff: `tasks.view`; and `tasks.manage` | Change one record in volunteer tasks. Send only the fields that change. |
| `DELETE /volunteer-tasks/manage/:id` | Staff: `tasks.view`; and `tasks.manage` | Remove one record from volunteer tasks. |

**Request bodies** (`*` = required; fields not listed are rejected)

- `POST /volunteer-tasks/manage`: `title`\* text (min 3, max 180); `description` text (max 5000); `assignedVolunteers`\* list of text; `campaign` string; `event` string; `startDate` value; `dueDate` value; `location` text (max 250); `status` `Assigned`, `In Progress`, `Submitted`, `Completed`, `Cancelled`; `reviewNotes` text (max 2000)
- `PATCH /volunteer-tasks/manage/:id`: `title` text (min 3, max 180); `description` text (max 5000); `assignedVolunteers` list of text; `campaign` string; `event` string; `startDate` value; `dueDate` value; `location` text (max 250); `status` `Assigned`, `In Progress`, `Submitted`, `Completed`, `Cancelled`; `reviewNotes` text (max 2000)

## Attendance

Dates are India Standard Time calendar days.

| Method and path | Access | Purpose |
|---|---|---|
| `POST /attendance/manage/bulk` | Staff: `attendance.manage` | Mark attendance for several volunteers for one day. |
| `GET /attendance/manage` | Staff: `attendance.view` | List attendance records. Supports the common list parameters. |
| `GET /attendance/manage/:id` | Staff: `attendance.view` | One record from attendance records. |
| `POST /attendance/manage` | Staff: `attendance.view`; and `attendance.manage` | Add to attendance records. |
| `PATCH /attendance/manage/:id` | Staff: `attendance.view`; and `attendance.manage` | Change one record in attendance records. Send only the fields that change. |
| `DELETE /attendance/manage/:id` | Staff: `attendance.view`; and `attendance.manage` | Remove one record from attendance records. |

**Request bodies** (`*` = required; fields not listed are rejected)

- `POST /attendance/manage/bulk`: `event` string; `task` string; `date`\* value; `entries`\* list of object { volunteer, status, notes }
- `POST /attendance/manage`: `volunteer`\* text; `event` string; `task` string; `date`\* value; `checkInTime` value; `checkOutTime` value; `status`\* `Present`, `Late`, `Absent`, `Excused`; `notes` text (max 1000)
- `PATCH /attendance/manage/:id`: `volunteer` text; `event` string; `task` string; `date` value; `checkInTime` value; `checkOutTime` value; `status` `Present`, `Late`, `Absent`, `Excused`; `notes` text (max 1000)

## Events

| Method and path | Access | Purpose |
|---|---|---|
| `GET /events` | Public | Published events. `when=past` for past events; `category`, `search`. |
| `GET /events/calendar` | Public | Events in one month: `month=YYYY-MM`. |
| `GET /events/feedback/:id` | Public | Open a signed feedback link (`?token=`). |
| `POST /events/feedback/:id` | Public | Submit a rating and comment once. Limit: 20 per 15 min. |
| `POST /events/manage/:id/request-feedback` | Staff: `events.manage` | Email feedback links to confirmed participants. |
| `GET /events/manage/:id/feedback-links` | Staff: `registrations.manage` | Feedback links to share manually. |
| `GET /events/manage` | Staff: `events.view` | List events. Supports the common list parameters and `published`, `status`, `category`. |
| `GET /events/manage/:id` | Staff: `events.view` | One record from events. |
| `POST /events/manage` | Staff: `events.view`; and `events.manage` | Add to events. |
| `PATCH /events/manage/:id` | Staff: `events.view`; and `events.manage` | Change one record in events. Send only the fields that change. |
| `DELETE /events/manage/:id` | Staff: `events.view`; and `events.manage` | Remove one record from events. |
| `GET /events/:slug` | Public | Event detail with registration state, albums and published feedback. |
| `POST /events/:slug/register` | Public (sign-in optional) | Register. Capacity and duplicate registrations are enforced atomically. Limit: 30 per 60 min. |

**Request bodies** (`*` = required; fields not listed are rejected)

- `POST /events/feedback/:id`: `token`\* text (max 200); `rating`\* whole number; `comment` text (max 2000)
- `POST /events/manage`: `title`\* text (min 3, max 180); `slug` text (max 100); `category` text (max 80); `shortDescription` text (max 500); `description` text (max 30000); `coverImage` string; `gallery` list of text; `startDate`\* value; `endDate`\* value; `location`\* text (max 250); `address` text (max 500); `mapLocation` text (max 1000); `campaign` string; `capacity` whole number; `registrationEnabled` boolean; `registrationDeadline` value; `status` `Scheduled`, `Cancelled`, `Completed`; `cancellationReason` text (max 600); `published` boolean; `featured` boolean; `speakers` list of object { name, title, bio, photo }; `seoTitle` text (max 180); `seoDescription` text (max 320)
- `PATCH /events/manage/:id`: `title` text (min 3, max 180); `slug` text (max 100); `category` text (max 80); `shortDescription` text (max 500); `description` text (max 30000); `coverImage` string; `gallery` list of text; `startDate` value; `endDate` value; `location` text (max 250); `address` text (max 500); `mapLocation` text (max 1000); `campaign` string; `capacity` whole number; `registrationEnabled` boolean; `registrationDeadline` value; `status` `Scheduled`, `Cancelled`, `Completed`; `cancellationReason` text (max 600); `published` boolean; `featured` boolean; `speakers` list of object { name, title, bio, photo }; `seoTitle` text (max 180); `seoDescription` text (max 320)
- `POST /events/:slug/register`: `participantName`\* text (min 2, max 120); `email`\* email; `phone`\* text; `consent`\* `true`; `website` text

## Event registrations

| Method and path | Access | Purpose |
|---|---|---|
| `GET /event-registrations/manage` | Staff: `registrations.view` | List with `event`, `registrationStatus`, `attendanceStatus`, `hasFeedback`. |
| `GET /event-registrations/manage/:id` | Staff: `registrations.view` | One registration. |
| `PATCH /event-registrations/manage/:id` | Staff: `registrations.manage` | Cancel or restore, mark attendance, publish feedback. |
| `POST /event-registrations/manage/attendance` | Staff: `registrations.manage` | Mark attendance for several confirmed registrations. |

**Request bodies** (`*` = required; fields not listed are rejected)

- `PATCH /event-registrations/manage/:id`: `registrationStatus` `Confirmed`, `Cancelled`; `attendanceStatus` `Not Marked`, `Attended`, `Absent`; `feedbackPublished` boolean
- `POST /event-registrations/manage/attendance`: `ids`\* list of text; `attendanceStatus`\* `Not Marked`, `Attended`, `Absent`

## News

| Method and path | Access | Purpose |
|---|---|---|
| `GET /news` | Public | Published articles; `category`, `tag`, `search`. |
| `GET /news/manage` | Staff: `news.manage` | List news articles. Supports the common list parameters and `status`, `category`, `featured`. |
| `GET /news/manage/:id` | Staff: `news.manage` | One record from news articles. |
| `POST /news/manage` | Staff: `news.manage` | Add to news articles. |
| `PATCH /news/manage/:id` | Staff: `news.manage` | Change one record in news articles. Send only the fields that change. |
| `DELETE /news/manage/:id` | Staff: `news.manage` | Remove one record from news articles. |
| `GET /news/:slug` | Public | Article and related articles. |

**Request bodies** (`*` = required; fields not listed are rejected)

- `POST /news/manage`: `title`\* text (min 3, max 200); `slug` text (max 100); `excerpt`\* text (min 10, max 500); `content`\* text (min 20, max 60000); `featuredImage` string; `author`\* text (max 120); `category`\* text (max 80); `tags` list of text (max 40); `campaign` string; `featured` boolean; `seoTitle` text (max 180); `seoDescription` text (max 320); `status` `Draft`, `Published`, `Archived`; `publishedAt` value
- `PATCH /news/manage/:id`: `title` text (min 3, max 200); `slug` text (max 100); `excerpt` text (min 10, max 500); `content` text (min 20, max 60000); `featuredImage` string; `author` text (max 120); `category` text (max 80); `tags` list of text (max 40); `campaign` string; `featured` boolean; `seoTitle` text (max 180); `seoDescription` text (max 320); `status` `Draft`, `Published`, `Archived`; `publishedAt` value

## Gallery

| Method and path | Access | Purpose |
|---|---|---|
| `GET /gallery` | Public | Published albums; `category`, `campaign`, `event`, `scope` = campaign or event. |
| `GET /gallery/media` | Public | Photos or videos across albums; `type` = image or video. |
| `GET /gallery/manage` | Staff: `gallery.manage` | List albums. Supports the common list parameters. |
| `PUT /gallery/manage/order` | Staff: `gallery.manage` | Save the display order of albums. |
| `GET /gallery/manage/:id` | Staff: `gallery.manage` | One record from albums. |
| `POST /gallery/manage` | Staff: `gallery.manage` | Add to albums. |
| `PATCH /gallery/manage/:id` | Staff: `gallery.manage` | Change one record in albums. Send only the fields that change. |
| `DELETE /gallery/manage/:id` | Staff: `gallery.manage` | Remove one record from albums. |
| `GET /gallery/:slug` | Public | One album. |

**Request bodies** (`*` = required; fields not listed are rejected)

- `PUT /gallery/manage/order`: `ids`\* list of text
- `POST /gallery/manage`: `title`\* text (min 2, max 180); `slug` text (max 100); `description` text (max 1000); `category` text (max 80); `campaign` string; `event` string; `mediaItems` list of text; `coverImage` string; `published` boolean; `displayOrder` whole number
- `PATCH /gallery/manage/:id`: `title` text (min 2, max 180); `slug` text (max 100); `description` text (max 1000); `category` text (max 80); `campaign` string; `event` string; `mediaItems` list of text; `coverImage` string; `published` boolean; `displayOrder` whole number

## Media and uploads

| Method and path | Access | Purpose |
|---|---|---|
| `GET /media/:id/content` | Public (sign-in optional) | File bytes. Public images accept `w` = 320, 640, 960 or 1600. Private files need permission or ownership. Supports byte ranges. |
| `GET /media` | Staff: `media.upload` or `media.manage` | Media library. `purpose=private-document` or `record-document` must be requested explicitly. |
| `POST /media` | Staff: `media.upload` or `media.manage` | Upload files. `purpose` = content (default), document, private-document or record-document. Limit: 200 per 15 min. Multipart files: `files` (up to 12). |
| `GET /media/:id/usage` | Staff: `media.upload` or `media.manage` | Where a file is used. |
| `PATCH /media/:id` | Staff: `media.upload` or `media.manage` | Edit alt text, caption and category. |
| `POST /media/:id/replace` | Staff: `media.upload` or `media.manage` | Replace a file everywhere it is used. Multipart files: `file`. |
| `DELETE /media/:id` | Staff: `media.upload` or `media.manage` | Delete an unused file (409 if in use). |

**Request bodies** (`*` = required; fields not listed are rejected)

- `POST /media`: `altText` text (max 250); `caption` text (max 400); `category` text (max 80); `purpose` `content`, `document`, `private-document`, `record-document`
- `PATCH /media/:id`: `altText` text (max 250); `caption` text (max 400); `category` text (max 80)

## Contact inquiries

| Method and path | Access | Purpose |
|---|---|---|
| `POST /inquiries` | Public | Send a contact message. Repeats within ten minutes are refused. Limit: 10 per 60 min. |
| `GET /inquiries/manage` | Staff: `inquiries.view` | List with `status`, `assignedTo`. |
| `GET /inquiries/manage/:id` | Staff: `inquiries.view` | One inquiry with notes. |
| `PATCH /inquiries/manage/:id` | Staff: `inquiries.manage` | Change status, assign, add a note or record the response. |

**Request bodies** (`*` = required; fields not listed are rejected)

- `POST /inquiries`: `name`\* text (min 2, max 120); `email`\* email; `phone` text; `subject`\* text (min 3, max 200); `message`\* text (min 10, max 5000); `website` text; `consent`\* `true`
- `PATCH /inquiries/manage/:id`: `status` `New`, `In Progress`, `Responded`, `Closed`; `assignedTo` string; `note` text (max 2000); `responseSummary` text (max 3000)

## Digital library

Documents are stored privately and released through a permission-checked route.

| Method and path | Access | Purpose |
|---|---|---|
| `GET /library` | Public | Public documents; `category`, `search`, date range, `sort`. |
| `GET /library/manage` | Staff: `library.manage` or `library.projects` | List library documents. With only `library.projects`, every `/library/manage` route is limited to project reports. |
| `GET /library/manage/:id` | Staff: `library.manage` or `library.projects` | One record from library documents. |
| `POST /library/manage` | Staff: `library.manage` or `library.projects` | Add to library documents. |
| `PATCH /library/manage/:id` | Staff: `library.manage` or `library.projects` | Change one record in library documents. Send only the fields that change. |
| `DELETE /library/manage/:id` | Staff: `library.manage` or `library.projects` | Remove one record from library documents. |
| `GET /library/:id/file` | Public (sign-in optional) | Preview a document, or `?download=1` where downloads are enabled. Limit: 120 per 15 min. |

**Request bodies** (`*` = required; fields not listed are rejected)

- `POST /library/manage`: `title`\* text (min 3, max 200); `slug` text (max 100); `description` text (max 2000); `category`\* text (max 80); `campaign` string; `file`\* text; `publicationDate` value; `visibility` `public`, `private`; `published` boolean; `downloadEnabled` boolean; `archived` boolean
- `PATCH /library/manage/:id`: `title` text (min 3, max 200); `slug` text (max 100); `description` text (max 2000); `category` text (max 80); `campaign` string; `file` text; `publicationDate` value; `visibility` `public`, `private`; `published` boolean; `downloadEnabled` boolean; `archived` boolean

## Team members

| Method and path | Access | Purpose |
|---|---|---|
| `GET /team` | Public | Active team members without private notes. |
| `GET /team/manage` | Staff: `team.view` | List team members. Supports the common list parameters and `active`, `group`. |
| `PUT /team/manage/order` | Staff: `team.view`; and `team.manage` | Save the display order of team members. |
| `GET /team/manage/:id` | Staff: `team.view` | One record from team members. |
| `POST /team/manage` | Staff: `team.view`; and `team.manage` | Add to team members. |
| `PATCH /team/manage/:id` | Staff: `team.view`; and `team.manage` | Change one record in team members. Send only the fields that change. |
| `DELETE /team/manage/:id` | Staff: `team.view`; and `team.manage` | Remove one record from team members. |

**Request bodies** (`*` = required; fields not listed are rejected)

- `PUT /team/manage/order`: `ids`\* list of text
- `POST /team/manage`: `name`\* text (min 2, max 120); `designation`\* text (max 120); `group` `Leadership`, `Team`; `department` text (max 100); `photograph` string; `biography` text (max 3000); `socialLinks` object { linkedin, x, facebook, instagram, youtube, whatsapp, email }; `displayOrder` whole number; `active` boolean; `joinedOn` value; `privateNotes` text (max 3000)
- `PATCH /team/manage/:id`: `name` text (min 2, max 120); `designation` text (max 120); `group` `Leadership`, `Team`; `department` text (max 100); `photograph` string; `biography` text (max 3000); `socialLinks` object { linkedin, x, facebook, instagram, youtube, whatsapp, email }; `displayOrder` whole number; `active` boolean; `joinedOn` value; `privateNotes` text (max 3000)

## Legal pages and FAQ

| Method and path | Access | Purpose |
|---|---|---|
| `GET /pages/manage` | Staff: `content.manage` | List pages. Supports the common list parameters. |
| `GET /pages/manage/:id` | Staff: `content.manage` | One record from pages. |
| `POST /pages/manage` | Staff: `content.manage` | Add to pages. |
| `PATCH /pages/manage/:id` | Staff: `content.manage` | Change one record in pages. Send only the fields that change. |
| `DELETE /pages/manage/:id` | Staff: `content.manage` | Remove a custom page. Required legal pages cannot be deleted or renamed. |
| `GET /pages/:slug` | Public | A published page. |

**Request bodies** (`*` = required; fields not listed are rejected)

- `POST /pages/manage`: `title`\* text (min 2, max 180); `slug` text (max 90); `summary` text (max 400); `content` text (max 60000); `items` list of object { question, answer, group }; `published` boolean; `needsReview` boolean; `seoTitle` text (max 180); `seoDescription` text (max 320)
- `PATCH /pages/manage/:id`: `title` text (min 2, max 180); `slug` text (max 90); `summary` text (max 400); `content` text (max 60000); `items` list of object { question, answer, group }; `published` boolean; `needsReview` boolean; `seoTitle` text (max 180); `seoDescription` text (max 320)

## Newsletter subscribers

| Method and path | Access | Purpose |
|---|---|---|
| `POST /subscribers` | Public | Subscribe with consent. Limit: 10 per 60 min. |
| `POST /subscribers/unsubscribe` | Public | Unsubscribe with a signed link. Limit: 20 per 15 min. |
| `GET /subscribers/manage` | Staff: `subscribers.manage` | List subscribers. Supports the common list parameters and `status`. |
| `GET /subscribers/manage/:id` | Staff: `subscribers.manage` | One record from subscribers. |
| `PATCH /subscribers/manage/:id` | Staff: `subscribers.manage` | Change one record in subscribers. Send only the fields that change. |
| `DELETE /subscribers/manage/:id` | Staff: `subscribers.manage` | Remove one record from subscribers. |

**Request bodies** (`*` = required; fields not listed are rejected)

- `POST /subscribers`: `email`\* email; `name` text (max 120); `consent`\* `true`; `website` text
- `POST /subscribers/unsubscribe`: `id`\* text; `token`\* text (max 200)
- `PATCH /subscribers/manage/:id`: `status` `subscribed`, `unsubscribed`; `name` text (max 120)

## Reports and exports

Types: ask `GET /reports/types`. Each user sees only the reports their role allows.

| Method and path | Access | Purpose |
|---|---|---|
| `GET /reports/types` | Staff: `reports.donations` or `reports.campaigns` or `reports.volunteers` or `reports.events` or `reports.inquiries` or `subscribers.manage` | Reports available to this user. |
| `GET /reports/history` | Staff: `reports.donations` or `reports.campaigns` or `reports.volunteers` or `reports.events` or `reports.inquiries` or `subscribers.manage` | Past exports. |
| `GET /reports/:type` | Staff: `reports.donations` or `reports.campaigns` or `reports.volunteers` or `reports.events` or `reports.inquiries` or `subscribers.manage` | Preview rows (paged), with the report’s filters. |
| `GET /reports/:type/export` | Staff: `reports.donations` or `reports.campaigns` or `reports.volunteers` or `reports.events` or `reports.inquiries` or `subscribers.manage` | Download: `format` = csv, xlsx or pdf. Limit: 60 per 15 min. |

## Settings

SEO, security, notification, list and navigation settings.

| Method and path | Access | Purpose |
|---|---|---|
| `GET /settings/public` | Public | SEO defaults, navigation menus, public lists and occasion types. |
| `GET /settings/status` | Staff: `settings.manage` or `backups.manage` | Whether email, storage and scheduled backups are configured. No secrets. |
| `GET /settings/manage/:key` | Staff | Read `seo`, `security`, `notifications`, `taxonomies`, `navigation` or `impact`. Each key has its own permission. |
| `PUT /settings/manage/:key` | Staff | Replace one of those settings. |

## HR staff records

Private. Never served publicly.

| Method and path | Access | Purpose |
|---|---|---|
| `GET /staff-records/manage` | Staff: `records.view` or `records.manage` | List staff records. Supports the common list parameters and `status`, `employmentType`, `department`. |
| `GET /staff-records/manage/:id` | Staff: `records.view` or `records.manage` | One record from staff records. |
| `POST /staff-records/manage` | Staff: `records.view` or `records.manage`; and `records.manage` | Add to staff records. |
| `PATCH /staff-records/manage/:id` | Staff: `records.view` or `records.manage`; and `records.manage` | Change one record in staff records. Send only the fields that change. |
| `DELETE /staff-records/manage/:id` | Staff: `records.view` or `records.manage`; and `records.manage` | Remove one record from staff records. |

**Request bodies** (`*` = required; fields not listed are rejected)

- `POST /staff-records/manage`: `fullName`\* text (min 2, max 120); `employeeCode` text (max 40); `designation` text (max 120); `department` text (max 120); `employmentType` `Employee`, `Contractor`, `Trustee`, `Consultant`, `Honorary`; `status` `Active`, `On Leave`, `Exited`; `email` email; `phone` text; `address` text (max 500); `emergencyContact` object { name, phone }; `joinedOn` value; `endedOn` value; `teamMember` string; `documents` list of text; `notes` text (max 3000)
- `PATCH /staff-records/manage/:id`: `fullName` text (min 2, max 120); `employeeCode` text (max 40); `designation` text (max 120); `department` text (max 120); `employmentType` `Employee`, `Contractor`, `Trustee`, `Consultant`, `Honorary`; `status` `Active`, `On Leave`, `Exited`; `email` email; `phone` text; `address` text (max 500); `emergencyContact` object { name, phone }; `joinedOn` value; `endedOn` value; `teamMember` string; `documents` list of text; `notes` text (max 3000)

## Administrative records

Private. Never served publicly.

| Method and path | Access | Purpose |
|---|---|---|
| `GET /admin-records/manage` | Staff: `records.view` or `records.manage` | List administrative records. Supports the common list parameters and `recordType`. |
| `GET /admin-records/manage/:id` | Staff: `records.view` or `records.manage` | One record from administrative records. |
| `POST /admin-records/manage` | Staff: `records.view` or `records.manage`; and `records.manage` | Add to administrative records. |
| `PATCH /admin-records/manage/:id` | Staff: `records.view` or `records.manage`; and `records.manage` | Change one record in administrative records. Send only the fields that change. |
| `DELETE /admin-records/manage/:id` | Staff: `records.view` or `records.manage`; and `records.manage` | Remove one record from administrative records. |

**Request bodies** (`*` = required; fields not listed are rejected)

- `POST /admin-records/manage`: `title`\* text (min 2, max 180); `recordType`\* `Policy`, `Agreement`, `Compliance`, `Meeting Minutes`, `Correspondence`, `Asset`, `Other`; `referenceNumber` text (max 80); `recordDate` value; `expiresOn` value; `description` text (max 3000); `documents` list of text
- `PATCH /admin-records/manage/:id`: `title` text (min 2, max 180); `recordType` `Policy`, `Agreement`, `Compliance`, `Meeting Minutes`, `Correspondence`, `Asset`, `Other`; `referenceNumber` text (max 80); `recordDate` value; `expiresOn` value; `description` text (max 3000); `documents` list of text

## Audit log

| Method and path | Access | Purpose |
|---|---|---|
| `GET /audit-logs` | Staff: `audit.view` | Audit entries; `actor`, `action`, `resource`, date range, `search`. |

## Backups

Super Admin only. See the deployment guide for restoring.

| Method and path | Access | Purpose |
|---|---|---|
| `GET /backups` | Staff: `backups.manage` | Backup history. |
| `POST /backups` | Staff: `backups.manage` | Run an encrypted backup now. Limit: 10 per 15 min. |
| `POST /backups/:id/restore-test` | Staff: `backups.manage` | Restore into a temporary database and compare counts. |
| `GET /backups/:id/download` | Staff: `backups.manage` | Download the encrypted file. |
| `DELETE /backups/:id` | Staff: `backups.manage` | Delete a backup. |

## Dashboard

| Method and path | Access | Purpose |
|---|---|---|
| `GET /admin/overview` | Staff: `overview.view` | Dashboard cards, charts and recent activity. `range` = 7d, 30d, 90d, year (default) or custom with `from` and `to`. Only sections the role may see are returned. |
| `GET /admin/notifications` | Staff | Counts of work waiting for this user. |
| `GET /admin/search` | Staff | Search across records the user may see (`q`, at least 2 characters). Limit: 200 per 15 min. |

## Search engines and link previews

Also served without the prefix as `/sitemap.xml` and `/robots.txt`.

| Method and path | Access | Purpose |
|---|---|---|
| `GET /seo/render` | Public | HTML with title, description, Open Graph and structured data for one `path`, for crawlers. |
| `GET /seo/sitemap.xml` | Public | Sitemap of public pages. |
| `GET /seo/robots.txt` | Public | Robots rules. |

_219 routes. Generated by `backend/scripts/generate-api-docs.js`; do not edit this file by hand._
