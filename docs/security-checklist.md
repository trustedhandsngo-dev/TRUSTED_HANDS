# Security checklist

Part 1 describes what the code does. Part 2 is for whoever operates the site. This is not the result of an independent security audit or penetration test.

## 1. Implemented in the application

### Accounts and sessions
- [x] Passwords: at least 10 characters, bcrypt cost 12; no default password
- [x] Short-lived access token in memory; rotating refresh token in an `httpOnly` cookie, stored only as a hash; reuse ends the session family
- [x] Logout, logout everywhere, per-session revocation; password change ends other sessions
- [x] Lock after repeated failures (configurable) plus rate limits; same response for unknown accounts
- [x] TOTP two-factor with encrypted secret, replay protection and hashed one-time recovery codes; can be required for staff
- [x] One-time email links stored hashed, with expiry

### Authorisation
- [x] Every staff route checks permissions on the server; reserved permissions stay with the Super Admin
- [x] Ownership checks for volunteer, donor and file access
- [x] The last active Super Admin cannot be removed or demoted; role escalation is refused
- [x] Account, session and role are re-read on every protected request

### Input and output
- [x] Strict schemas: unknown fields are rejected, so status or totals cannot be supplied by a client
- [x] MongoDB operator and prototype keys rejected; search text escaped
- [x] Content rendered without raw HTML; email templates escape values
- [x] Spreadsheet formula injection neutralised in CSV and Excel exports
- [x] Errors return no stack traces

### Transport and browser
- [x] Helmet headers on the API; content security policy and related headers on the website
- [x] CORS allow-list, origin check on writes, custom header required on cookie endpoints
- [x] Secure, `SameSite` cookies in production

### Files
- [x] Content-signature and extension check, size limits, images re-encoded
- [x] Random storage names; path traversal prevented
- [x] Private files served only after permission or ownership checks, with `no-store`

### Money and personal data
- [x] No card numbers, UPI PINs, OTPs or banking passwords are requested or stored
- [x] A screenshot never verifies a payment; a person must confirm it
- [x] Pending, rejected and reversed donations are excluded from totals
- [x] Duplicate transaction references refused; one active receipt per donation
- [x] PAN encrypted (AES-256-GCM), shown only on request to verifiers, and each view audited
- [x] Anonymous donors are hidden publicly; receipt verification masks names
- [x] Audit log of sensitive actions with secrets redacted
- [x] Query strings omitted from access logs; sensitive email bodies not stored in production
- [x] Encrypted backups

## 2. Operator checklist

### Before launch
- [ ] Generate new, different secrets for production and store `DATA_ENCRYPTION_KEY` safely
- [ ] HTTPS everywhere; `COOKIE_SECURE=true`; correct `FRONTEND_URL` and `TRUST_PROXY`
- [ ] Database user with least privilege, long password, restricted network access
- [ ] Repository private; no `.env`, uploads or backups committed; secret scanning on
- [ ] `ADMIN_SETUP_SECRET` removed; two-factor required for staff
- [ ] One named account per person with the smallest suitable role
- [ ] `npm audit` reviewed in all three packages
- [ ] Privacy policy, terms and donation policy reviewed for the law that applies to you (for India, including the Digital Personal Data Protection Act)

### Regularly
- [ ] Monthly: review accounts, roles and the audit log; run a restore test; update dependencies
- [ ] Immediately disable accounts of people who leave
- [ ] Reconcile verified donations against bank statements

### If something goes wrong
1. Deactivate affected accounts (their sessions stop working at once).
2. Rotate the JWT secrets to sign everyone out.
3. Rotate Cloudinary, Brevo and database credentials.
4. Do **not** simply change `DATA_ENCRYPTION_KEY`: existing PAN values, two-factor secrets and backups would become unreadable. Plan re-encryption.
5. Preserve logs and take a backup before cleaning up; notify affected people and authorities as required.

## Known gaps
- No malware scanning of uploaded documents. Staff should treat files from the public with care.
- No CAPTCHA; public forms rely on rate limits and a hidden-field trap.
- Rate limits are per API instance.
- The website's content security policy allows inline styles.
- No automated key rotation.
