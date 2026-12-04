# Database schema

MongoDB through Mongoose. This file is generated from the models in `backend/src/models`, so it matches the code at the time of release. 33 collections.

## Conventions

- Every collection has `_id` and, unless noted by its absence in the code, `createdAt` and `updatedAt`. They are not repeated below.
- MongoDB must run as a **replica set**: verification, reversal, receipt issue and registration use multi-document transactions.
- Money is stored in rupees as numbers with at most two decimal places. Campaign totals are aggregated from donations whose status is `Verified`.
- Dates are stored in UTC. Dates without a time (for example attendance) represent a day in India Standard Time.
- Sensitive values: passwords are bcrypt hashes; PAN numbers and two-factor secrets are encrypted with `DATA_ENCRYPTION_KEY`; refresh and one-time tokens are stored as hashes. No UPI PIN, banking password or card data is ever collected.
- Records created by the sample seed carry `isSample: true`.

## Integrity rules enforced by the database

Unique indexes (listed per collection) guarantee, among other things, one account per email, one active receipt per donation, unique transaction references among donations that are pending or verified, one registration per email per event, and one attendance row per volunteer, day and activity.

Run `npm run db:indexes` after the first deployment and after upgrades.

## Collections

### AdminRecord

Collection `adminRecords`. Private administrative records.

| Field | Type | Rules |
| --- | --- | --- |
| `title` | String | required |
| `recordType` | String | required; one of `Policy`, `Agreement`, `Compliance`, `Meeting Minutes`, `Correspondence`, `Asset`, `Other` |
| `referenceNumber` | String | default `""` |
| `recordDate` | Date |  |
| `expiresOn` | Date |  |
| `description` | String | default `""` |
| `documents` | [ObjectId → Media] |  |
| `isSample` | Boolean | default `false` |
| `createdBy` | ObjectId → User |  |
| `updatedBy` | ObjectId → User |  |

Indexes:

- `recordType: 1`
- `recordDate: 1`
- `recordType: 1`
- `recordDate: 1`

### Attendance

Collection `attendance`. One row per volunteer, day and activity.

| Field | Type | Rules |
| --- | --- | --- |
| `volunteer` | ObjectId → Volunteer | required |
| `event` | ObjectId → Event |  |
| `task` | ObjectId → VolunteerTask |  |
| `date` | Date | required |
| `checkInTime` | Date |  |
| `checkOutTime` | Date |  |
| `status` | String | required; one of `Present`, `Late`, `Absent`, `Excused` |
| `markedBy` | ObjectId → User |  |
| `notes` | String | default `""` |

Indexes:

- `date: 1`
- `date: 1`
- `volunteer: 1, date: 1, event: 1, task: 1` (unique)

### AuditLog

Collection `auditlogs`. Who changed what and when.

| Field | Type | Rules |
| --- | --- | --- |
| `actor` | ObjectId → User |  |
| `actorName` | String | default `""` |
| `action` | String | required |
| `resource` | String | required |
| `resourceId` | String | default `""` |
| `ip` | String | default `""` |
| `metadata` | Mixed |  |
| `before` | Mixed |  |
| `after` | Mixed |  |

Indexes:

- `actor: 1`
- `action: 1`
- `resource: 1`
- `actor: 1`
- `action: 1`
- `resource: 1`
- `createdAt: -1`

### AuthToken

Collection `authtokens`. One-time password reset, account setup and email verification tokens (stored hashed).

| Field | Type | Rules |
| --- | --- | --- |
| `user` | ObjectId → User | required |
| `type` | String | required; one of `verify-email`, `reset-password` |
| `tokenHash` | String | required; unique |
| `expiresAt` | Date | required |
| `usedAt` | Date |  |

Indexes:

- `user: 1`
- `tokenHash: 1` (unique)
- `user: 1`
- `tokenHash: 1` (unique)
- `expiresAt: 1` (expires after 0s)

### Backup

Collection `backups`. Encrypted backup history.

| Field | Type | Rules |
| --- | --- | --- |
| `fileName` | String | required |
| `size` | Number |  |
| `checksum` | String | default `""` |
| `status` | String | one of `running`, `completed`, `failed`; default `running` |
| `trigger` | String | one of `manual`, `scheduled`, `cli`; default `manual` |
| `counts` | Mixed |  |
| `remoteCopy` | String | default `""` |
| `error` | String | default `""` |
| `createdBy` | ObjectId → User |  |
| `restoreTestedAt` | Date |  |
| `restoreTestPassed` | Boolean |  |

### Campaign

Collection `campaigns`. Fundraising campaigns. Raised amounts are calculated from verified donations, never stored.

| Field | Type | Rules |
| --- | --- | --- |
| `title` | String | required |
| `slug` | String | required; unique |
| `category` | ObjectId → CampaignCategory | required |
| `shortDescription` | String | required |
| `fullDescription` | String | default `""` |
| `problemStatement` | String | default `""` |
| `coverImage` | ObjectId → Media |  |
| `galleryImages` | [ObjectId → Media] |  |
| `videos` | [ObjectId → Media] |  |
| `targetAmount` | Number | required |
| `startDate` | Date |  |
| `endDate` | Date |  |
| `status` | String | one of `Draft`, `Published`, `Paused`, `Completed`, `Archived`; default `Draft` |
| `featured` | Boolean | default `false` |
| `objectives` | [String] |  |
| `impactInformation` | [subdocument] |  |
| `impactInformation[].amount` | Number |  |
| `impactInformation[].description` | String | default `""` |
| `updates` | [subdocument] |  |
| `updates[].title` | String | default `""` |
| `updates[].body` | String | default `""` |
| `updates[].date` | Date |  |
| `updates[].image` | ObjectId → Media |  |
| `beneficiaries` | Number | default `0` |
| `seoTitle` | String | default `""` |
| `seoDescription` | String | default `""` |
| `createdBy` | ObjectId → User |  |
| `updatedBy` | ObjectId → User |  |
| `isSample` | Boolean | default `false` |

Indexes:

- `slug: 1` (unique)
- `category: 1`
- `status: 1`
- `featured: 1`
- `slug: 1` (unique)
- `category: 1`
- `status: 1`
- `featured: 1`
- `status: 1, createdAt: -1`

### CampaignCategory

Collection `campaignCategories`. Campaign categories.

| Field | Type | Rules |
| --- | --- | --- |
| `name` | String | required; unique |
| `slug` | String | required; unique |
| `description` | String | default `""` |
| `image` | ObjectId → Media |  |
| `active` | Boolean | default `true` |
| `displayOrder` | Number | default `0` |
| `isSample` | Boolean | default `false` |

Indexes:

- `name: 1` (unique)
- `slug: 1` (unique)
- `name: 1` (unique)
- `slug: 1` (unique)

### Counter

Collection `counters`. Sequences for reference and receipt numbers.

| Field | Type | Rules |
| --- | --- | --- |
| `seq` | Number | default `0` |

### Donation

Collection `donations`. Donor submissions and offline gifts.

| Field | Type | Rules |
| --- | --- | --- |
| `donationReferenceId` | String | required; unique |
| `donorName` | String | required |
| `donorEmail` | String | default `""` |
| `donorPhone` | String | default `""` |
| `address` | String | default `""` |
| `panEncrypted` | String | hidden unless requested |
| `panMasked` | String | default `""` |
| `amount` | Number | required |
| `campaign` | ObjectId → Campaign |  |
| `donationPurpose` | String | required |
| `package.item` | ObjectId → DonationPackage |  |
| `package.name` | String | default `""` |
| `package.unitAmount` | Number |  |
| `package.quantity` | Number |  |
| `paymentMethod` | String | required; one of `UPI`, `Bank Transfer` |
| `transactionReference` | String | required |
| `transactionKey` | String |  |
| `transactionDate` | Date | required |
| `paymentScreenshot` | ObjectId → Media |  |
| `donorMessage` | String | default `""` |
| `isAnonymous` | Boolean | default `false` |
| `specialOccasion.type` | String | one of (empty), `Birthday`, `Anniversary`, `Wedding`, `Graduation`, `Memorial`, `Other`; default `""` |
| `specialOccasion.honoree` | String | default `""` |
| `specialOccasion.date` | Date |  |
| `status` | String | one of `Pending Verification`, `Verified`, `Rejected`; default `Pending Verification` |
| `source` | String | one of `online`, `offline`; default `online` |
| `submittedAt` | Date |  |
| `consentAt` | Date |  |
| `verifiedAt` | Date |  |
| `verifiedBy` | ObjectId → User |  |
| `rejectedAt` | Date |  |
| `rejectedBy` | ObjectId → User |  |
| `rejectionReason` | String | default `""` |
| `reversal.at` | Date |  |
| `reversal.by` | ObjectId → User |  |
| `reversal.reason` | String | default `""` |
| `internalNotes` | [subdocument] |  |
| `internalNotes[].note` | String | required |
| `internalNotes[].by` | ObjectId → User |  |
| `internalNotes[].at` | Date |  |
| `receipt` | ObjectId → Receipt |  |
| `createdBy` | ObjectId → User |  |
| `isSample` | Boolean | default `false` |

Indexes:

- `donationReferenceId: 1` (unique)
- `donorEmail: 1`
- `campaign: 1`
- `status: 1`
- `donationReferenceId: 1` (unique)
- `donorEmail: 1`
- `campaign: 1`
- `status: 1`
- `transactionKey: 1` (unique, only where `{"transactionKey":{"$type":"string"}}`)
- `status: 1, createdAt: -1`
- `campaign: 1, status: 1`
- `verifiedAt: -1`

### DonationPackage

Collection `donationPackages`. Suggested gifts with a fixed unit price.

| Field | Type | Rules |
| --- | --- | --- |
| `name` | String | required |
| `description` | String | default `""` |
| `unitAmount` | Number | required |
| `unitLabel` | String | default `unit` |
| `allowQuantity` | Boolean | default `true` |
| `campaign` | ObjectId → Campaign |  |
| `occasion` | String | default `""` |
| `image` | ObjectId → Media |  |
| `active` | Boolean | default `true` |
| `displayOrder` | Number | default `0` |
| `isSample` | Boolean | default `false` |

Indexes:

- `campaign: 1`
- `campaign: 1`

### EmailLog

Collection `emailLogs`. Each email attempted, with its delivery status.

| Field | Type | Rules |
| --- | --- | --- |
| `to` | String | required |
| `template` | String | required |
| `subject` | String | required |
| `status` | String | required; one of `sent`, `logged`, `failed` |
| `error` | String | default `""` |
| `providerId` | String | default `""` |
| `html` | String |  |

Indexes:

- `template: 1`
- `status: 1`
- `template: 1`
- `status: 1`

### Event

Collection `events`. Events.

| Field | Type | Rules |
| --- | --- | --- |
| `title` | String | required |
| `slug` | String | required; unique |
| `category` | String | default `""` |
| `shortDescription` | String | default `""` |
| `description` | String | default `""` |
| `coverImage` | ObjectId → Media |  |
| `gallery` | [ObjectId → Media] |  |
| `startDate` | Date | required |
| `endDate` | Date | required |
| `location` | String | required |
| `address` | String | default `""` |
| `mapLocation` | String | default `""` |
| `campaign` | ObjectId → Campaign |  |
| `capacity` | Number | default `0` |
| `registeredCount` | Number | default `0` |
| `registrationEnabled` | Boolean | default `true` |
| `registrationDeadline` | Date |  |
| `status` | String | one of `Scheduled`, `Cancelled`, `Completed`; default `Scheduled` |
| `cancellationReason` | String | default `""` |
| `published` | Boolean | default `false` |
| `featured` | Boolean | default `false` |
| `speakers` | [subdocument] |  |
| `speakers[].name` | String | default `""` |
| `speakers[].title` | String | default `""` |
| `speakers[].bio` | String | default `""` |
| `speakers[].photo` | ObjectId → Media |  |
| `seoTitle` | String | default `""` |
| `seoDescription` | String | default `""` |
| `createdBy` | ObjectId → User |  |
| `updatedBy` | ObjectId → User |  |
| `isSample` | Boolean | default `false` |

Indexes:

- `slug: 1` (unique)
- `category: 1`
- `startDate: 1`
- `published: 1`
- `slug: 1` (unique)
- `category: 1`
- `startDate: 1`
- `published: 1`

### EventRegistration

Collection `eventRegistrations`. Registrations, attendance and feedback.

| Field | Type | Rules |
| --- | --- | --- |
| `event` | ObjectId → Event | required |
| `participantName` | String | required |
| `email` | String | required |
| `phone` | String | required |
| `user` | ObjectId → User |  |
| `volunteer` | ObjectId → Volunteer |  |
| `registrationStatus` | String | one of `Confirmed`, `Cancelled`; default `Confirmed` |
| `attendanceStatus` | String | one of `Not Marked`, `Attended`, `Absent`; default `Not Marked` |
| `registrationDate` | Date |  |
| `feedback.rating` | Number |  |
| `feedback.comment` | String | default `""` |
| `feedback.at` | Date |  |
| `feedback.published` | Boolean | default `false` |

Indexes:

- `email: 1`
- `email: 1`
- `event: 1, email: 1` (unique, only where `{"registrationStatus":"Confirmed"}`)

### Gallery

Collection `galleries`. Photo and video albums.

| Field | Type | Rules |
| --- | --- | --- |
| `title` | String | required |
| `slug` | String | required; unique |
| `description` | String | default `""` |
| `category` | String | default `""` |
| `campaign` | ObjectId → Campaign |  |
| `event` | ObjectId → Event |  |
| `mediaItems` | [ObjectId → Media] |  |
| `coverImage` | ObjectId → Media |  |
| `published` | Boolean | default `false` |
| `displayOrder` | Number | default `0` |
| `isSample` | Boolean | default `false` |

Indexes:

- `slug: 1` (unique)
- `category: 1`
- `campaign: 1`
- `event: 1`
- `published: 1`
- `slug: 1` (unique)
- `category: 1`
- `campaign: 1`
- `event: 1`
- `published: 1`

### HomeSection

Collection `homeSections`. Ordered homepage sections.

| Field | Type | Rules |
| --- | --- | --- |
| `type` | String | required; one of `hero`, `intro`, `about`, `stats`, `campaigns`, `steps`, `impact`, `occasions`, `stories`, `events`, `news`, `gallery`, `volunteer`, `transparency`, `cta`, `social`, `newsletter`, `contact`, `custom` |
| `eyebrow` | String | default `""` |
| `title` | String | default `""` |
| `description` | String | default `""` |
| `image` | ObjectId → Media |  |
| `video` | ObjectId → Media |  |
| `buttons` | [subdocument] |  |
| `buttons[].label` | String | default `""` |
| `buttons[].url` | String | default `""` |
| `buttons[].style` | String | one of `primary`, `secondary`; default `primary` |
| `items` | [subdocument] |  |
| `items[].title` | String | default `""` |
| `items[].description` | String | default `""` |
| `items[].value` | String | default `""` |
| `items[].url` | String | default `""` |
| `items[].image` | ObjectId → Media |  |
| `featured` | [ObjectId] |  |
| `limit` | Number | default `3` |
| `background` | String | one of `paper`, `white`, `tint`, `dark`; default `paper` |
| `enabled` | Boolean | default `true` |
| `displayOrder` | Number | default `0` |
| `isSample` | Boolean | default `false` |

Indexes:

- `displayOrder: 1`
- `displayOrder: 1`

### Inquiry

Collection `inquiries`. Contact form messages.

| Field | Type | Rules |
| --- | --- | --- |
| `name` | String | required |
| `email` | String | required |
| `phone` | String | default `""` |
| `subject` | String | default `""` |
| `message` | String | required |
| `status` | String | one of `New`, `In Progress`, `Responded`, `Closed`; default `New` |
| `assignedTo` | ObjectId → User |  |
| `adminNotes` | [subdocument] |  |
| `adminNotes[].note` | String | required |
| `adminNotes[].by` | ObjectId → User |  |
| `adminNotes[].at` | Date |  |
| `responseSummary` | String | default `""` |
| `respondedAt` | Date |  |

Indexes:

- `status: 1`
- `assignedTo: 1`
- `status: 1`
- `assignedTo: 1`
- `createdAt: -1`

### LibraryDocument

Collection `libraryDocuments`. Digital library entries pointing at a privately stored file.

| Field | Type | Rules |
| --- | --- | --- |
| `title` | String | required |
| `slug` | String | required; unique |
| `description` | String | default `""` |
| `category` | String | required |
| `campaign` | ObjectId → Campaign |  |
| `file` | ObjectId → Media | required |
| `fileType` | String | default `""` |
| `fileSize` | Number |  |
| `publicationDate` | Date |  |
| `visibility` | String | one of `public`, `private`; default `public` |
| `published` | Boolean | default `false` |
| `downloadEnabled` | Boolean | default `true` |
| `archived` | Boolean | default `false` |
| `downloadCount` | Number | default `0` |
| `uploadedBy` | ObjectId → User |  |
| `isSample` | Boolean | default `false` |

Indexes:

- `slug: 1` (unique)
- `category: 1`
- `publicationDate: 1`
- `published: 1`
- `slug: 1` (unique)
- `category: 1`
- `publicationDate: 1`
- `published: 1`

### Media

Collection `media`. Every uploaded file; public or private.

| Field | Type | Rules |
| --- | --- | --- |
| `filename` | String | required |
| `originalName` | String | default `""` |
| `resourceType` | String | required; one of `image`, `video`, `raw` |
| `mimeType` | String | required |
| `fileSize` | Number | required |
| `provider` | String | required; one of `cloudinary`, `local` |
| `publicId` | String | required |
| `secureUrl` | String | default `""` |
| `version` | Number |  |
| `width` | Number |  |
| `height` | Number |  |
| `altText` | String | default `""` |
| `caption` | String | default `""` |
| `category` | String | default `""` |
| `purpose` | String | default `content` |
| `uploadedBy` | ObjectId → User |  |
| `visibility` | String | one of `public`, `private`; default `public` |
| `isSample` | Boolean | default `false` |

Indexes:

- `resourceType: 1`
- `publicId: 1`
- `purpose: 1`
- `visibility: 1`
- `resourceType: 1`
- `publicId: 1`
- `purpose: 1`
- `visibility: 1`

### News

Collection `news`. Articles.

| Field | Type | Rules |
| --- | --- | --- |
| `title` | String | required |
| `slug` | String | required; unique |
| `excerpt` | String | default `""` |
| `content` | String | default `""` |
| `featuredImage` | ObjectId → Media |  |
| `author` | String | default `""` |
| `category` | String | default `""` |
| `tags` | [String] |  |
| `campaign` | ObjectId → Campaign |  |
| `featured` | Boolean | default `false` |
| `seoTitle` | String | default `""` |
| `seoDescription` | String | default `""` |
| `status` | String | one of `Draft`, `Published`, `Archived`; default `Draft` |
| `publishedAt` | Date |  |
| `createdBy` | ObjectId → User |  |
| `updatedBy` | ObjectId → User |  |
| `isSample` | Boolean | default `false` |

Indexes:

- `slug: 1` (unique)
- `category: 1`
- `campaign: 1`
- `slug: 1` (unique)
- `category: 1`
- `campaign: 1`
- `status: 1, publishedAt: -1`

### OrganizationInfo

Collection `organizationInfo`. The single organisation profile: identity, branding, contact, payment, receipt and tax details.

| Field | Type | Rules |
| --- | --- | --- |
| `singleton` | String | unique; default `main` |
| `name` | String | required |
| `websiteName` | String | default `""` |
| `tagline` | String | default `""` |
| `description` | String | default `""` |
| `introduction` | String | default `""` |
| `history` | String | default `""` |
| `mission` | String | default `""` |
| `vision` | String | default `""` |
| `values` | [subdocument] |  |
| `values[].title` | String | default `""` |
| `values[].description` | String | default `""` |
| `objectives` | [String] |  |
| `approach` | String | default `""` |
| `areasOfWork` | [subdocument] |  |
| `areasOfWork[].title` | String | default `""` |
| `areasOfWork[].description` | String | default `""` |
| `founder.name` | String | default `""` |
| `founder.designation` | String | default `""` |
| `founder.message` | String | default `""` |
| `founder.biography` | String | default `""` |
| `founder.photo` | ObjectId → Media |  |
| `structure` | [subdocument] |  |
| `structure[].title` | String | default `""` |
| `structure[].description` | String | default `""` |
| `achievements` | [subdocument] |  |
| `achievements[].title` | String | default `""` |
| `achievements[].description` | String | default `""` |
| `achievements[].year` | String | default `""` |
| `awards` | [subdocument] |  |
| `awards[].title` | String | default `""` |
| `awards[].description` | String | default `""` |
| `awards[].year` | String | default `""` |
| `awards[].image` | ObjectId → Media |  |
| `registrations` | [subdocument] |  |
| `registrations[].label` | String | default `""` |
| `registrations[].number` | String | default `""` |
| `registrations[].notes` | String | default `""` |
| `registrations[].document` | ObjectId → Media |  |
| `registrations[].visible` | Boolean | default `false` |
| `photos` | [ObjectId → Media] |  |
| `address` | String | default `""` |
| `phone` | String | default `""` |
| `email` | String | default `""` |
| `emergencyContact` | String | default `""` |
| `officeHours` | String | default `""` |
| `mapEmbedUrl` | String | default `""` |
| `mapLink` | String | default `""` |
| `social.facebook` | String | default `""` |
| `social.instagram` | String | default `""` |
| `social.x` | String | default `""` |
| `social.youtube` | String | default `""` |
| `social.linkedin` | String | default `""` |
| `social.whatsapp` | String | default `""` |
| `logo` | ObjectId → Media |  |
| `footerLogo` | ObjectId → Media |  |
| `favicon` | ObjectId → Media |  |
| `colors.primary` | String | default `#174D3C` |
| `colors.secondary` | String | default `#23845B` |
| `colors.accent` | String | default `#E8B85C` |
| `footerText` | String | default `""` |
| `copyrightText` | String | default `""` |
| `donation.upiId` | String | default `""` |
| `donation.upiName` | String | default `""` |
| `donation.upiQr` | ObjectId → Media |  |
| `donation.bank.accountHolder` | String | default `""` |
| `donation.bank.bankName` | String | default `""` |
| `donation.bank.accountNumber` | String | default `""` |
| `donation.bank.ifsc` | String | default `""` |
| `donation.bank.branch` | String | default `""` |
| `donation.bank.accountType` | String | default `""` |
| `donation.instructions` | String | default `""` |
| `donation.minimumAmount` | Number | default `10` |
| `donation.suggestedAmounts` | [Number] |  |
| `tax.enabled80G` | Boolean | default `false` |
| `tax.statement` | String | default `""` |
| `tax.approvalNumber` | String | default `""` |
| `receipt.prefix` | String | default `RCPT` |
| `receipt.signatoryName` | String | default `""` |
| `receipt.signatoryTitle` | String | default `""` |
| `receipt.signature` | ObjectId → Media |  |
| `receipt.footerNote` | String | default `""` |
| `isSample` | Boolean | default `false` |

Indexes:

- `singleton: 1` (unique)
- `singleton: 1` (unique)

### Page

Collection `pages`. Legal pages and FAQ.

| Field | Type | Rules |
| --- | --- | --- |
| `slug` | String | required; unique |
| `title` | String | required |
| `summary` | String | default `""` |
| `content` | String | default `""` |
| `items` | [subdocument] |  |
| `items[].question` | String | default `""` |
| `items[].answer` | String | default `""` |
| `items[].group` | String | default `""` |
| `published` | Boolean | default `true` |
| `needsReview` | Boolean | default `false` |
| `seoTitle` | String | default `""` |
| `seoDescription` | String | default `""` |
| `updatedBy` | ObjectId → User |  |

Indexes:

- `slug: 1` (unique)
- `slug: 1` (unique)

### Receipt

Collection `receipts`. Receipts with a frozen snapshot of the data they were issued from.

| Field | Type | Rules |
| --- | --- | --- |
| `receiptNumber` | String | required; unique |
| `donation` | ObjectId → Donation | required |
| `active` | Boolean | default `true` |
| `donorName` | String | required |
| `donorEmail` | String | default `""` |
| `amount` | Number | required |
| `campaign` | ObjectId → Campaign |  |
| `paymentMethod` | String | required |
| `transactionReference` | String | required |
| `verifiedAt` | Date | required |
| `snapshot` | Mixed | required |
| `pdf` | ObjectId → Media |  |
| `emailStatus` | String | one of `pending`, `sent`, `logged`, `failed`, `not-sent`, `not-applicable`; default `pending` |
| `emailedAt` | Date |  |
| `emailError` | String | default `""` |
| `generatedAt` | Date |  |
| `generatedBy` | ObjectId → User |  |
| `cancelledAt` | Date |  |
| `cancelledBy` | ObjectId → User |  |
| `cancelReason` | String | default `""` |
| `history` | [subdocument] |  |
| `history[].action` | String | default `""` |
| `history[].by` | ObjectId → User |  |
| `history[].at` | Date |  |
| `history[].detail` | String | default `""` |

Indexes:

- `receiptNumber: 1` (unique)
- `generatedAt: 1`
- `receiptNumber: 1` (unique)
- `generatedAt: 1`
- `donation: 1` (unique, only where `{"active":true}`)

### Report

Collection `reports`. Report export history.

| Field | Type | Rules |
| --- | --- | --- |
| `type` | String | required |
| `format` | String | required |
| `filters` | Mixed |  |
| `rowCount` | Number |  |
| `fileName` | String | default `""` |
| `generatedBy` | ObjectId → User |  |

Indexes:

- `type: 1`
- `type: 1`

### Role

Collection `roles`. Named sets of permissions.

| Field | Type | Rules |
| --- | --- | --- |
| `key` | String | required; unique |
| `name` | String | required |
| `description` | String | default `""` |
| `permissions` | [String] |  |
| `isSystem` | Boolean | default `false` |

Indexes:

- `key: 1` (unique)
- `key: 1` (unique)

### Session

Collection `sessions`. One row per refresh token. Rotated on every refresh; reuse ends the whole family.

| Field | Type | Rules |
| --- | --- | --- |
| `user` | ObjectId → User | required |
| `tokenHash` | String | required; unique |
| `family` | String | required |
| `expiresAt` | Date | required |
| `rotatedAt` | Date |  |
| `revokedAt` | Date |  |
| `ip` | String | default `""` |
| `userAgent` | String | default `""` |

Indexes:

- `user: 1`
- `tokenHash: 1` (unique)
- `family: 1`
- `user: 1`
- `tokenHash: 1` (unique)
- `family: 1`
- `expiresAt: 1` (expires after 0s)

### Setting

Collection `settings`. Keyed website settings (SEO, security, notifications, categories, navigation, impact figures).

| Field | Type | Rules |
| --- | --- | --- |
| `key` | String | required; unique |
| `value` | Mixed | required |
| `updatedBy` | ObjectId → User |  |

Indexes:

- `key: 1` (unique)
- `key: 1` (unique)

### StaffRecord

Collection `staffRecords`. Private HR records.

| Field | Type | Rules |
| --- | --- | --- |
| `fullName` | String | required |
| `employeeCode` | String | default `""` |
| `designation` | String | default `""` |
| `department` | String | default `""` |
| `employmentType` | String | one of `Employee`, `Contractor`, `Trustee`, `Consultant`, `Honorary`; default `Employee` |
| `status` | String | one of `Active`, `On Leave`, `Exited`; default `Active` |
| `email` | String | default `""` |
| `phone` | String | default `""` |
| `address` | String | default `""` |
| `emergencyContact.name` | String | default `""` |
| `emergencyContact.phone` | String | default `""` |
| `joinedOn` | Date |  |
| `endedOn` | Date |  |
| `teamMember` | ObjectId → TeamMember |  |
| `documents` | [ObjectId → Media] |  |
| `isSample` | Boolean | default `false` |
| `notes` | String | default `""` |
| `createdBy` | ObjectId → User |  |
| `updatedBy` | ObjectId → User |  |

Indexes:

- `department: 1`
- `status: 1`
- `department: 1`
- `status: 1`

### Subscriber

Collection `subscribers`. Newsletter consent records.

| Field | Type | Rules |
| --- | --- | --- |
| `email` | String | required; unique |
| `name` | String | default `""` |
| `status` | String | one of `subscribed`, `unsubscribed`; default `subscribed` |
| `consentAt` | Date |  |
| `unsubscribedAt` | Date |  |

Indexes:

- `email: 1` (unique)
- `status: 1`
- `email: 1` (unique)
- `status: 1`

### TeamMember

Collection `teamMembers`. Public team profiles.

| Field | Type | Rules |
| --- | --- | --- |
| `name` | String | required |
| `designation` | String | required |
| `group` | String | one of `Leadership`, `Team`; default `Team` |
| `department` | String | default `""` |
| `photograph` | ObjectId → Media |  |
| `biography` | String | default `""` |
| `socialLinks.linkedin` | String | default `""` |
| `socialLinks.x` | String | default `""` |
| `socialLinks.email` | String | default `""` |
| `displayOrder` | Number | default `0` |
| `active` | Boolean | default `true` |
| `joinedOn` | Date |  |
| `privateNotes` | String | default `""` |
| `isSample` | Boolean | default `false` |

Indexes:

- `active: 1`
- `active: 1`

### User

Collection `users`. Sign-in accounts for staff and volunteers.

| Field | Type | Rules |
| --- | --- | --- |
| `name` | String | required |
| `email` | String | required; unique |
| `phone` | String | default `""` |
| `passwordHash` | String | required; hidden unless requested |
| `userType` | String | required; one of `staff`, `volunteer` |
| `role` | ObjectId → Role |  |
| `status` | String | one of `active`, `inactive`; default `active` |
| `isEmailVerified` | Boolean | default `false` |
| `mustChangePassword` | Boolean | default `false` |
| `lastLoginAt` | Date |  |
| `passwordChangedAt` | Date |  |
| `failedLogins` | Number | default `0`; hidden unless requested |
| `lockedUntil` | Date | hidden unless requested |
| `twoFactorEnabled` | Boolean | default `false` |
| `twoFactorSecret` | String | hidden unless requested |
| `twoFactorPendingSecret` | String | hidden unless requested |
| `twoFactorLastStep` | Number | hidden unless requested |
| `recoveryCodes` | [String] | hidden unless requested |
| `notifications.inquiries` | Boolean | default `true` |
| `notifications.donations` | Boolean | default `true` |
| `notifications.volunteers` | Boolean | default `true` |

Indexes:

- `email: 1` (unique)
- `userType: 1`
- `status: 1`
- `email: 1` (unique)
- `userType: 1`
- `status: 1`

### Volunteer

Collection `volunteers`. Approved volunteer profiles.

| Field | Type | Rules |
| --- | --- | --- |
| `user` | ObjectId → User | required; unique |
| `fullName` | String | required |
| `email` | String | required |
| `phone` | String | required |
| `dateOfBirth` | Date |  |
| `address` | String | default `""` |
| `city` | String | default `""` |
| `education` | String | default `""` |
| `skills` | [String] |  |
| `interests` | [String] |  |
| `workingArea` | String | default `""` |
| `availability` | String | default `""` |
| `experience` | String | default `""` |
| `emergencyContact.name` | String | default `""` |
| `emergencyContact.phone` | String | default `""` |
| `profileImage` | ObjectId → Media |  |
| `resume` | ObjectId → Media |  |
| `status` | String | one of `Active`, `Inactive`; default `Active` |
| `joinedAt` | Date |  |
| `assignedCampaigns` | [ObjectId → Campaign] |  |
| `certificates` | [subdocument] |  |
| `certificates[].title` | String | default `""` |
| `certificates[].file` | ObjectId → Media |  |
| `certificates[].issuedAt` | Date |  |
| `isSample` | Boolean | default `false` |

Indexes:

- `user: 1` (unique)
- `city: 1`
- `status: 1`
- `user: 1` (unique)
- `city: 1`
- `status: 1`

### VolunteerApplication

Collection `volunteerApplications`. Applications and their review history.

| Field | Type | Rules |
| --- | --- | --- |
| `user` | ObjectId → User | required |
| `fullName` | String | required |
| `email` | String | required |
| `phone` | String | required |
| `dateOfBirth` | Date |  |
| `address` | String | default `""` |
| `city` | String | default `""` |
| `education` | String | default `""` |
| `skills` | [String] |  |
| `interests` | [String] |  |
| `workingArea` | String | default `""` |
| `availability` | String | default `""` |
| `experience` | String | default `""` |
| `emergencyContact.name` | String | default `""` |
| `emergencyContact.phone` | String | default `""` |
| `profileImage` | ObjectId → Media |  |
| `resume` | ObjectId → Media |  |
| `motivation` | String | required |
| `termsAcceptedAt` | Date | required |
| `submittedAt` | Date |  |
| `status` | String | one of `Pending`, `Under Review`, `Approved`, `Rejected`; default `Pending` |
| `reviewedBy` | ObjectId → User |  |
| `reviewNotes` | [subdocument] |  |
| `reviewNotes[].note` | String | required |
| `reviewNotes[].by` | ObjectId → User |  |
| `reviewNotes[].at` | Date |  |
| `rejectionReason` | String | default `""` |
| `approvedAt` | Date |  |
| `history` | [subdocument] |  |
| `history[].status` | String | default `""` |
| `history[].by` | ObjectId → User |  |
| `history[].at` | Date |  |
| `history[].note` | String | default `""` |
| `isSample` | Boolean | default `false` |

Indexes:

- `user: 1`
- `city: 1`
- `status: 1`
- `user: 1`
- `city: 1`
- `status: 1`

### VolunteerTask

Collection `volunteerTasks`. Tasks, submissions and history.

| Field | Type | Rules |
| --- | --- | --- |
| `title` | String | required |
| `description` | String | default `""` |
| `assignedVolunteers` | [ObjectId → Volunteer] |  |
| `campaign` | ObjectId → Campaign |  |
| `event` | ObjectId → Event |  |
| `startDate` | Date |  |
| `dueDate` | Date |  |
| `location` | String | default `""` |
| `status` | String | one of `Assigned`, `In Progress`, `Submitted`, `Completed`, `Cancelled`; default `Assigned` |
| `createdBy` | ObjectId → User |  |
| `submissions` | [subdocument] |  |
| `submissions[].volunteer` | ObjectId → Volunteer |  |
| `submissions[].notes` | String | default `""` |
| `submissions[].proof` | ObjectId → Media |  |
| `submissions[].at` | Date |  |
| `reviewNotes` | String | default `""` |
| `completedAt` | Date |  |
| `history` | [subdocument] |  |
| `history[].status` | String | default `""` |
| `history[].by` | ObjectId → User |  |
| `history[].at` | Date |  |
| `history[].note` | String | default `""` |

Indexes:

- `status: 1`
- `status: 1`
- `assignedVolunteers: 1, status: 1`
