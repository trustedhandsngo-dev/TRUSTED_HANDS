# Administrator guide

## Signing in
Open `/admin/login`. A new account sets its password from the emailed link (or the one-time password from the command line). If two-factor authentication is required, set it up under your account page and keep the recovery codes somewhere safe.

## Roles
| Role | Can do |
|---|---|
| Super Admin | Everything, including users, roles, security, backups, payment and receipt settings, and reversing a verification |
| Project Manager | Campaigns, packages, events, registrations, news, gallery, project reports, related reports |
| Volunteer Coordinator | Applications, volunteers, tasks, attendance, related reports |
| HR | Team and private staff records, inquiries, permitted volunteer information, related reports |

Roles can be adjusted or added under **Roles**. The menu shows only what your role allows, and the server enforces the same rules.

## First-day checklist
1. **Organization → Identity, Contact, Branding**: name, contacts, map, logo, favicon, colours.
2. **Organization → Donation details**: UPI ID, QR image, bank account, instructions, minimum and suggested amounts. Check them with a small real transfer. Never enter a PIN, password or card detail.
3. **Organization → Receipts and 80G**: receipt prefix, signatory, signature. Enable 80G wording only if you hold a valid approval.
4. **Organization → Registrations**: only registrations you actually hold; mark which are public.
5. **About page** and **Team**.
6. **Pages and FAQ**: replace the sample legal text with reviewed text.
7. **Homepage**: arrange, edit and preview sections.
8. **Settings**: menus, lists, impact figures, notifications, security.
9. Remove sample content (`npm run seed -- --remove` on the server), clear "This is demonstration content", then allow search engines under **Settings → Search and sharing**. Seeding switches search listing off.

## Donations and receipts
1. **Donations** → open a *Pending Verification* entry (the dashboard and bell show how many wait).
2. Compare amount, reference and date **with the bank or UPI statement**. A screenshot alone is not proof.
3. **Verify** (adds to totals, issues one receipt, emails the donor) or **Reject** with a reason the donor receives.
4. **Record offline donation** for cash or direct transfers received outside the form; verify immediately if you are permitted and have confirmed it.
5. A wrong verification: Super Admin → **Reverse verification**. The receipt is cancelled and totals recalculate.
6. **Receipts**: view (including PDF and email status), download, resend, rebuild the PDF, cancel with a reason and issue a corrected one.

If the message says email is not configured, nothing was delivered. Download the receipt and send it yourself, or configure Brevo.

## Campaigns and giving packages
Create a campaign with category, summary, target and dates. A cover image is required to publish. *Draft* is private; *Paused* stops giving; *Completed* and *Archived* close it. Add updates and impact notes as work progresses. A campaign with donations cannot be deleted: archive it. **Giving packages** are fixed amounts, optionally per unit with quantity and linked to an occasion or campaign.

## Volunteers
- **Applications**: open, set *Under Review*, add notes, ask for information, then approve or reject with a reason. Approval opens the volunteer's dashboard.
- **Volunteers**: edit profiles, assign campaigns, upload certificates, deactivate.
- **Tasks**: assign with due date and location; review submitted proof and mark completed.
- **Attendance**: mark one person or a group; edits are audited.

## Events
Create the event with start, end, place, capacity and deadline, then publish. Changing time or place emails registrants; cancelling requires a reason and notifies them. **Registrations**: mark attendance, cancel, export. After the event, request feedback and choose which comments to publish.

## Content
- **News**: draft, publish or schedule with a future date.
- **Gallery**: upload photos and videos, caption them, reorder albums, publish. Get consent before publishing people, especially children.
- **Digital library**: upload a document, choose public or private and whether download is allowed.
- **Media library**: reuse, describe, replace or delete files; a file in use cannot be deleted. Write meaningful alternative text.

- **Pages**: edit the legal pages, FAQ and the *Volunteer with us* information page (why volunteer, opportunities, benefits and questions). These pages cannot be deleted; unpublish instead. Starter text is marked as a draft until you clear *needs review*.
- **Volunteer stories and testimonials**: publish news in the *Volunteer Stories* category to show them on the volunteer page. For the homepage, add a *Testimonials* section and enter only words people have agreed to share.
- **Campaign categories**: twenty cause areas are created on first start. Rename, hide or delete them under Campaigns > Categories.

Text fields: leave a blank line between paragraphs, start a heading with `## ` and list items with `- `.

New entries join the end of hand-ordered lists (move them with the arrows); gallery albums appear newest first.

## Inquiries and subscribers
Assign an inquiry, add notes, record your response and close it. Replies are sent from your own email. Export subscribers and respect unsubscriptions.

## Staff and records
Private personnel and administrative records with documents. Nothing here appears on the website.

## Reports
Choose a report, filter, preview and export as CSV, Excel or PDF (PDF shows up to 5,000 rows). Exports are logged. Exported files contain personal data: store and delete them responsibly.

## Users, audit log and backups
- **Users**: create staff accounts, change roles, deactivate, send a reset. Sensitive changes ask for your password.
- **Audit log**: filter by person, action, record type and date.
- **Settings → System and backups**: run, download, restore-test and delete backups. Restoring is a server command (see the deployment guide).
