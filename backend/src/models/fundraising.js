import { model, makeSchema, ref, refs, req, str, noteSchema, Schema } from './base.js';
import { CAMPAIGN_STATUS, DONATION_STATUS, PAYMENT_METHODS, OCCASIONS } from '../config/constants.js';

export const CampaignCategory = model('CampaignCategory', makeSchema({
  name: req(80, { unique: true }),
  slug: req(100, { unique: true }),
  description: str(600),
  image: ref('Media'),
  active: { type: Boolean, default: true },
  displayOrder: { type: Number, default: 0 },
  isSample: { type: Boolean, default: false },
}), 'campaignCategories');

const campaignSchema = makeSchema({
  title: req(180),
  slug: req(100, { unique: true }),
  category: ref('CampaignCategory', { required: true, index: true }),
  shortDescription: req(500),
  fullDescription: str(30000),
  problemStatement: str(5000),
  coverImage: ref('Media'),
  galleryImages: refs('Media'),
  videos: refs('Media'),
  targetAmount: { type: Number, required: true, min: 1 },
  startDate: Date,
  endDate: Date,
  status: { type: String, enum: CAMPAIGN_STATUS, default: 'Draft', index: true },
  featured: { type: Boolean, default: false, index: true },
  objectives: [{ type: String, maxlength: 600 }],
  impactInformation: [{ amount: { type: Number, min: 0 }, description: str(300), _id: false }],
  updates: [{ title: str(180), body: str(5000), date: { type: Date, default: Date.now }, image: ref('Media'), _id: false }],
  beneficiaries: { type: Number, default: 0, min: 0 },
  seoTitle: str(180),
  seoDescription: str(320),
  createdBy: ref('User'),
  updatedBy: ref('User'),
  isSample: { type: Boolean, default: false },
});
campaignSchema.index({ status: 1, createdAt: -1 });
export const Campaign = model('Campaign', campaignSchema);

export const DonationPackage = model('DonationPackage', makeSchema({
  name: req(150),
  description: str(600),
  unitAmount: { type: Number, required: true, min: 1 },
  unitLabel: str(40, { default: 'unit' }),
  allowQuantity: { type: Boolean, default: true },
  campaign: ref('Campaign', { index: true }),
  occasion: str(40),
  image: ref('Media'),
  active: { type: Boolean, default: true },
  displayOrder: { type: Number, default: 0 },
  isSample: { type: Boolean, default: false },
}), 'donationPackages');

const donationSchema = makeSchema({
  donationReferenceId: req(30, { unique: true }),
  donorName: req(120),
  donorEmail: str(160, { lowercase: true, index: true }),
  donorPhone: str(20),
  address: str(500),
  panEncrypted: { type: String, select: false },
  panMasked: str(10),
  amount: { type: Number, required: true, min: 1 },
  campaign: ref('Campaign', { index: true }),
  donationPurpose: req(150),
  package: { item: ref('DonationPackage'), name: str(150), unitAmount: Number, quantity: Number },
  paymentMethod: { type: String, enum: PAYMENT_METHODS, required: true },
  transactionReference: req(60),
  // Present only while a donation is live, so a rejected reference can be submitted again.
  transactionKey: String,
  transactionDate: { type: Date, required: true },
  paymentScreenshot: ref('Media'),
  // Optional public photo. Shown on the website only for a verified donation whose donor did not choose privacy.
  donorPhoto: ref('Media'),
  donorMessage: str(1000),
  isAnonymous: { type: Boolean, default: false },
  specialOccasion: { type: { type: String, enum: ['', ...OCCASIONS], default: '' }, honoree: str(120), date: Date },
  status: { type: String, enum: Object.values(DONATION_STATUS), default: DONATION_STATUS.PENDING, index: true },
  source: { type: String, enum: ['online', 'offline'], default: 'online' },
  submittedAt: { type: Date, default: Date.now },
  consentAt: Date,
  verifiedAt: Date,
  verifiedBy: ref('User'),
  rejectedAt: Date,
  rejectedBy: ref('User'),
  rejectionReason: str(600),
  reversal: { at: Date, by: ref('User'), reason: str(600) },
  internalNotes: [noteSchema],
  receipt: ref('Receipt'),
  createdBy: ref('User'),
  isSample: { type: Boolean, default: false },
}, { toJSON: { transform: (_d, out) => { delete out.panEncrypted; delete out.transactionKey; return out; } } });
donationSchema.index({ transactionKey: 1 }, { unique: true, partialFilterExpression: { transactionKey: { $type: 'string' } } });
donationSchema.index({ status: 1, createdAt: -1 });
donationSchema.index({ campaign: 1, status: 1 });
donationSchema.index({ verifiedAt: -1 });
export const Donation = model('Donation', donationSchema);

const receiptSchema = makeSchema({
  receiptNumber: req(40, { unique: true }),
  donation: ref('Donation', { required: true }),
  active: { type: Boolean, default: true },
  donorName: req(120),
  donorEmail: str(160),
  amount: { type: Number, required: true },
  campaign: ref('Campaign'),
  paymentMethod: req(30),
  transactionReference: req(60),
  verifiedAt: { type: Date, required: true },
  snapshot: { type: Schema.Types.Mixed, required: true },
  pdf: ref('Media'),
  emailStatus: { type: String, enum: ['pending', 'sent', 'logged', 'failed', 'not-sent', 'not-applicable'], default: 'pending' },
  emailedAt: Date,
  emailError: str(500),
  generatedAt: { type: Date, default: Date.now, index: true },
  generatedBy: ref('User'),
  cancelledAt: Date,
  cancelledBy: ref('User'),
  cancelReason: str(600),
  history: [{ action: str(40), by: ref('User'), at: { type: Date, default: Date.now }, detail: str(300) }],
});
// The database itself guarantees a donation never has two active receipts.
receiptSchema.index({ donation: 1 }, { unique: true, partialFilterExpression: { active: true } });
export const Receipt = model('Receipt', receiptSchema);
