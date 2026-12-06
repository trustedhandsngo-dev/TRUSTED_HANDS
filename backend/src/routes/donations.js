import { Router } from 'express';
import { z } from 'zod';
import { Donation, Receipt } from '../models/index.js';
import * as service from '../services/donations.js';
import { receiptPdf, emailReceipt, downloadUrl } from '../services/receipts.js';
import { getOrganization, getSetting } from '../services/settings.js';
import { audit } from '../services/audit.js';
import { staff, optionalAuth, identify, authenticate } from '../middleware/auth.js';
import { validate, parse } from '../middleware/validate.js';
import { singleFile, namedFiles } from '../middleware/upload.js';
import { deleteMedia } from '../services/media.js';
import { limiter, rejectUnsafeInput } from '../middleware/security.js';
import { DONATION_STATUS, PAYMENT_METHODS, OCCASIONS } from '../config/constants.js';
import { hasPermission } from '../config/permissions.js';
import { allOf, paginate, parsePaging, parseSort, searchFilter, pickFilters, dateRange } from '../utils/query.js';
import { ok, created, paged } from '../utils/respond.js';
import { badRequest, forbidden, notFound } from '../utils/ApiError.js';
import { checkLink, decrypt } from '../utils/crypto.js';
import { bool, email, int, money, objectId, optionalId, idParam, optionalDate, optionalText, optionalPhone, phone, text } from '../validators/common.js';

const pan = z.preprocess((v) => String(v ?? '').trim().toUpperCase(), z.union([z.literal(''), z.string().regex(/^[A-Z]{5}[0-9]{4}[A-Z]$/, 'PAN looks like ABCDE1234F')])).optional();
const transactionDate = z.coerce.date({ error: 'Enter the payment date' })
  .refine((d) => d.getTime() <= Date.now() + 86400000, 'The payment date cannot be in the future')
  .refine((d) => d.getTime() > Date.now() - 400 * 86400000, 'The payment date is too old. Please contact us.');

const common = {
  donorName: text(120, 2), address: optionalText(500), pan, amount: money, campaign: optionalId, donationPurpose: text(150),
  paymentMethod: z.enum(PAYMENT_METHODS),
  transactionReference: z.string().trim().min(6, 'At least 6 characters').max(60).regex(/^[A-Za-z0-9 /_-]+$/, 'Use letters and digits only'),
  transactionDate, donorMessage: optionalText(1000), isAnonymous: bool.optional(),
  occasionType: z.enum(['', ...OCCASIONS]).optional(), honoree: optionalText(120), occasionDate: optionalDate,
};
// strictObject refuses unknown fields, so a donor cannot send status, verifiedAt or similar.
export const publicSchema = z.strictObject({
  ...common, donorEmail: email, donorPhone: phone, packageId: z.union([z.literal(''), objectId]).optional(), quantity: int(1, 1000).optional(),
  consent: z.preprocess((v) => v === true || v === 'true', z.literal(true, { error: 'Please accept the privacy notice' })),
  website: z.string().max(0, 'Submission rejected').optional(),
});
export const offlineSchema = z.strictObject({
  ...common, donorEmail: z.union([z.literal(''), email]).optional(), donorPhone: optionalPhone, verifyNow: bool.optional(),
});

export const donationRoutes = Router();

donationRoutes.get('/payment-details', async (_req, res) => {
  const org = await getOrganization('donation.upiQr');
  const { donationPurposes } = await getSetting('taxonomies');
  const d = org.donation ?? {};
  return ok(res, {
    isSample: org.isSample,
    upi: d.upiId ? { id: d.upiId, name: d.upiName, qr: d.upiQr } : null,
    bank: d.bank?.accountNumber ? d.bank : null,
    instructions: d.instructions, minimumAmount: d.minimumAmount, suggestedAmounts: d.suggestedAmounts,
    purposes: donationPurposes,
    taxStatement: org.tax?.enabled80G ? org.tax.statement : '',
  });
});

donationRoutes.post('/', limiter({ windowMinutes: 60, limit: 20 }), optionalAuth, namedFiles('screenshot', 'photo'), rejectUnsafeInput, async (req, res) => {
  const { consent: _c, website: _w, ...input } = parse(publicSchema, req.body);
  const donation = await service.createDonation(input, { file: req.files?.screenshot?.[0], photo: req.files?.photo?.[0], user: req.user });
  if (req.user && req.user.email === donation.donorEmail) await Donation.updateOne({ _id: donation._id }, { createdBy: req.user._id });
  return created(res, { reference: donation.donationReferenceId, status: donation.status, amount: donation.amount }, 'Thank you. Your donation is pending verification.');
});

const donorView = (d, receipt) => ({
  reference: d.donationReferenceId, amount: d.amount, status: d.status, purpose: d.donationPurpose, campaign: d.campaign?.title ?? '',
  paymentMethod: d.paymentMethod, submittedAt: d.submittedAt, verifiedAt: d.verifiedAt,
  rejectionReason: d.status === DONATION_STATUS.REJECTED ? d.rejectionReason : '',
  receipt: receipt && d.status === DONATION_STATUS.VERIFIED ? { number: receipt.receiptNumber, downloadUrl: downloadUrl(receipt, 900) } : null,
});

donationRoutes.post('/lookup', limiter({ limit: 15 }), validate({ body: z.strictObject({ reference: text(40), email }) }), async (req, res) => {
  const donation = await Donation.findOne({ donationReferenceId: req.body.reference.toUpperCase(), donorEmail: req.body.email }).populate({ path: 'campaign', select: 'title' });
  if (!donation) throw notFound('A donation with that reference and email');
  const receipt = await Receipt.findOne({ donation: donation._id, active: true });
  return ok(res, donorView(donation, receipt));
});

donationRoutes.get('/mine', authenticate, async (req, res) => {
  // Matching by address is only safe once the account holder has proved they own it.
  if (!req.user.isEmailVerified) return ok(res, { emailVerified: false, donations: [] });
  const rows = await Donation.find({ donorEmail: req.user.email }).sort('-createdAt').limit(200).populate({ path: 'campaign', select: 'title' });
  const receipts = await Receipt.find({ donation: { $in: rows.map((r) => r._id) }, active: true });
  const byDonation = new Map(receipts.map((r) => [String(r.donation), r]));
  return ok(res, { emailVerified: true, donations: rows.map((d) => donorView(d, byDonation.get(String(d._id)))) });
});

const manage = Router();
donationRoutes.use('/manage', manage);

export function donationFilter(query) {
  const amount = {};
  if (query.min && Number.isFinite(Number(query.min))) amount.$gte = Number(query.min);
  if (query.max && Number.isFinite(Number(query.max))) amount.$lte = Number(query.max);
  return allOf(
    pickFilters(query, { status: 'string', campaign: 'id', paymentMethod: 'string', source: 'string' }),
    searchFilter(query.search, ['donationReferenceId', 'donorName', 'donorEmail', 'donorPhone', 'transactionReference']),
    dateRange(query, 'submittedAt'),
    Object.keys(amount).length ? { amount } : {},
  );
}

manage.get('/', ...staff('donations.view'), async (req, res) => {
  const filter = donationFilter(req.query);
  const result = await paginate(Donation, filter, parsePaging(req.query), { sort: parseSort(req.query.sort, ['amount', 'submittedAt', 'donorName', 'status'], '-submittedAt'), populate: { path: 'campaign', select: 'title' } });
  const totals = await Donation.aggregate([{ $match: Donation.find(filter).cast() }, { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$amount' } } }]);
  return paged(res, { ...result, meta: { ...result.meta, totals } });
});

manage.get('/donors', ...staff('donations.view'), async (req, res) => {
  const paging = parsePaging(req.query);
  const match = searchFilter(req.query.search, ['donorName', 'donorEmail', 'donorPhone']);
  const [result] = await Donation.aggregate([
    { $match: match },
    { $sort: { createdAt: -1 } },
    { $group: { _id: { $cond: [{ $eq: ['$donorEmail', ''] }, { $toString: '$_id' }, '$donorEmail'] }, name: { $first: '$donorName' }, email: { $first: '$donorEmail' }, phone: { $first: '$donorPhone' }, donations: { $sum: 1 }, verifiedAmount: { $sum: { $cond: [{ $eq: ['$status', DONATION_STATUS.VERIFIED] }, '$amount', 0] } }, lastAt: { $first: '$createdAt' } } },
    { $sort: { lastAt: -1 } },
    { $facet: { items: [{ $skip: paging.skip }, { $limit: paging.limit }], total: [{ $count: 'n' }] } },
  ]);
  const total = result.total[0]?.n ?? 0;
  return paged(res, { items: result.items, meta: { page: paging.page, limit: paging.limit, total, pages: Math.max(1, Math.ceil(total / paging.limit)) } });
});

manage.post('/offline', ...staff('donations.manage'), singleFile('screenshot'), rejectUnsafeInput, async (req, res) => {
  const { verifyNow, ...input } = parse(offlineSchema, req.body);
  if (verifyNow && !hasPermission(req.user, 'donations.verify')) throw forbidden('You cannot verify donations');
  const donation = await service.createDonation({ ...input, donorEmail: input.donorEmail ?? '' }, { file: req.file, user: req.user, source: 'offline' });
  await audit(req, 'offline-donation', 'donation', donation._id, { after: { amount: donation.amount, reference: donation.donationReferenceId } });
  if (!verifyNow) return created(res, { donation }, 'Offline donation recorded as pending');
  const result = await service.verifyDonation(donation._id, { user: req.user, note: 'Recorded and verified as an offline donation' });
  await audit(req, 'verify', 'donation', donation._id, { metadata: { receipt: result.receipt.receiptNumber } });
  return created(res, result, 'Offline donation recorded and verified');
});

manage.get('/:id', ...staff('donations.view'), validate({ params: idParam }), async (req, res) => {
  const donation = await Donation.findById(req.params.id).populate([
    'paymentScreenshot', 'donorPhoto', { path: 'campaign', select: 'title slug' }, { path: 'verifiedBy', select: 'name' }, { path: 'rejectedBy', select: 'name' },
    { path: 'internalNotes.by', select: 'name' }, { path: 'reversal.by', select: 'name' }, { path: 'createdBy', select: 'name' },
  ]);
  if (!donation) throw notFound('Donation');
  const receipts = await Receipt.find({ donation: donation._id }).sort('-generatedAt').select('-snapshot');
  return ok(res, { donation, receipts });
});

/** Lets staff take a donor's public photo down without rejecting the donation. */
manage.delete('/:id/photo', ...staff('donations.manage', 'donations.verify'), validate({ params: idParam }), async (req, res) => {
  const donation = await Donation.findById(req.params.id);
  if (!donation) throw notFound('Donation');
  if (!donation.donorPhoto) throw badRequest('This donation has no photo');
  const photo = donation.donorPhoto;
  await Donation.updateOne({ _id: donation._id }, { $unset: { donorPhoto: 1 } });
  await deleteMedia(photo);
  await audit(req, 'remove-photo', 'donation', donation._id);
  return ok(res, {}, 'Photo removed');
});

manage.get('/:id/pan', ...staff('donations.verify'), validate({ params: idParam }), async (req, res) => {
  const donation = await Donation.findById(req.params.id).select('+panEncrypted');
  if (!donation) throw notFound('Donation');
  await audit(req, 'view-pan', 'donation', donation._id);
  return ok(res, { pan: donation.panEncrypted ? decrypt(donation.panEncrypted) : '' });
});

const confirmed = z.literal(true, { error: 'Confirmation is required' });
manage.post('/:id/verify', ...staff('donations.verify'), validate({ params: idParam, body: z.strictObject({ confirm: confirmed, note: optionalText(2000) }) }), async (req, res) => {
  const result = await service.verifyDonation(req.params.id, { user: req.user, note: req.body.note });
  await audit(req, 'verify', 'donation', req.params.id, { metadata: { receipt: result.receipt.receiptNumber, amount: result.donation.amount } });
  return ok(res, result, 'Donation verified and receipt issued');
});
manage.post('/:id/reject', ...staff('donations.verify'), validate({ params: idParam, body: z.strictObject({ confirm: confirmed, reason: text(600, 5), note: optionalText(2000) }) }), async (req, res) => {
  const result = await service.rejectDonation(req.params.id, { user: req.user, reason: req.body.reason, note: req.body.note });
  await audit(req, 'reject', 'donation', req.params.id, { metadata: { reason: req.body.reason } });
  return ok(res, result, 'Donation rejected');
});
manage.post('/:id/reverse', ...staff('donations.reverse'), validate({ params: idParam, body: z.strictObject({ confirm: confirmed, reason: text(600, 10) }) }), async (req, res) => {
  const result = await service.reverseDonation(req.params.id, { user: req.user, reason: req.body.reason });
  await audit(req, 'reverse', 'donation', req.params.id, { metadata: { reason: req.body.reason, receipt: result.receipt?.receiptNumber } });
  return ok(res, result, 'Verification reversed and receipt cancelled');
});
manage.post('/:id/notes', ...staff('donations.manage', 'donations.verify'), validate({ params: idParam, body: z.strictObject({ note: text(2000) }) }), async (req, res) => {
  const donation = await Donation.findByIdAndUpdate(req.params.id, { $push: { internalNotes: { note: req.body.note, by: req.user._id } } });
  if (!donation) throw notFound('Donation');
  await audit(req, 'note', 'donation', donation._id);
  return ok(res, {}, 'Note added');
});

/* ---------- receipts ---------- */
export const receiptRoutes = Router();

const mask = (name) => name.split(/\s+/).map((p) => `${[...p][0] ?? ''}${'•'.repeat(Math.min(6, Math.max(1, [...p].length - 1)))}`).join(' ');

receiptRoutes.get('/verify/:number', limiter({ limit: 40 }), async (req, res) => {
  const r = await Receipt.findOne({ receiptNumber: String(req.params.number).toUpperCase() });
  if (!r) throw notFound('Receipt');
  return ok(res, {
    receiptNumber: r.receiptNumber, valid: r.active, status: r.active ? 'Valid' : 'Cancelled', donorName: mask(r.donorName), amount: r.amount,
    issuedOn: r.generatedAt, donatedOn: r.snapshot.transactionDate, organisation: r.snapshot.organisation.name, isSample: Boolean(r.snapshot.isSample),
  });
});

const receiptManage = Router();
receiptRoutes.use('/manage', receiptManage);
receiptManage.get('/', ...staff('receipts.view'), async (req, res) => {
  const filter = allOf(
    searchFilter(req.query.search, ['receiptNumber', 'donorName', 'donorEmail', 'transactionReference']),
    pickFilters(req.query, { active: 'bool', emailStatus: 'string' }), dateRange(req.query, 'generatedAt'),
  );
  return paged(res, await paginate(Receipt, filter, parsePaging(req.query), { sort: parseSort(req.query.sort, ['generatedAt', 'amount', 'donorName'], '-generatedAt'), select: '-snapshot -history' }));
});
receiptManage.get('/:id', ...staff('receipts.view'), validate({ params: idParam }), async (req, res) => {
  const receipt = await Receipt.findById(req.params.id).populate([{ path: 'history.by', select: 'name' }, { path: 'campaign', select: 'title' }]);
  if (!receipt) throw notFound('Receipt');
  return ok(res, receipt);
});
const findReceipt = async (id) => {
  const receipt = await Receipt.findById(id);
  if (!receipt) throw notFound('Receipt');
  return receipt;
};
receiptManage.post('/reissue', ...staff('receipts.manage'), validate({ body: z.strictObject({ donationId: objectId }) }), async (req, res) => {
  const receipt = await service.reissueReceipt(req.body.donationId, req.user);
  await audit(req, 'reissue', 'receipt', receipt._id);
  return created(res, receipt, 'A new receipt was issued');
});
receiptManage.post('/:id/regenerate', ...staff('receipts.manage'), validate({ params: idParam }), async (req, res) => {
  const receipt = await findReceipt(req.params.id);
  await receiptPdf(receipt, { rebuild: true });
  await Receipt.updateOne({ _id: receipt._id }, { $push: { history: { action: 'regenerated', by: req.user._id } } });
  await audit(req, 'regenerate', 'receipt', receipt._id);
  return ok(res, {}, 'The PDF was regenerated from the original record');
});
receiptManage.post('/:id/resend', ...staff('receipts.manage'), validate({ params: idParam }), async (req, res) => {
  const receipt = await findReceipt(req.params.id);
  if (!receipt.active) throw badRequest('A cancelled receipt cannot be sent');
  if (!receipt.donorEmail) throw badRequest('This donor has no email address');
  const result = await emailReceipt(receipt, req.user._id);
  await audit(req, 'resend', 'receipt', receipt._id, { metadata: { status: result.status } });
  const message = { sent: 'Receipt sent', logged: 'Email service is not configured: a preview was saved and nothing was delivered', failed: 'Delivery failed' }[result.status];
  return ok(res, { status: result.status, error: result.error }, message);
});
receiptManage.post('/:id/cancel', ...staff('receipts.manage'), validate({ params: idParam, body: z.strictObject({ confirm: confirmed, reason: text(600, 10) }) }), async (req, res) => {
  const receipt = await Receipt.findOneAndUpdate(
    { _id: req.params.id, active: true },
    { active: false, cancelledAt: new Date(), cancelledBy: req.user._id, cancelReason: req.body.reason, $push: { history: { action: 'cancelled', by: req.user._id, detail: req.body.reason } } },
    { returnDocument: 'after' },
  );
  if (!receipt) throw badRequest('This receipt is already cancelled');
  await receiptPdf(receipt, { rebuild: true });
  await audit(req, 'cancel', 'receipt', receipt._id, { metadata: { reason: req.body.reason } });
  return ok(res, {}, 'Receipt cancelled. You can now issue a corrected receipt for the donation.');
});

receiptRoutes.get('/:id/download', limiter({ limit: 60 }), identify, validate({ params: idParam }), async (req, res) => {
  const receipt = await findReceipt(req.params.id);
  const isStaff = req.staffCleared && hasPermission(req.user, 'receipts.view');
  const isOwner = req.user?.isEmailVerified && receipt.donorEmail && req.user.email === receipt.donorEmail;
  const byLink = checkLink('receipt', String(receipt._id), req.query.token);
  if (!isStaff && !((isOwner || byLink) && receipt.active)) throw forbidden('You are not allowed to download this receipt');
  const buffer = await receiptPdf(receipt);
  res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${receipt.receiptNumber}.pdf"`, 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' });
  return res.send(buffer);
});
