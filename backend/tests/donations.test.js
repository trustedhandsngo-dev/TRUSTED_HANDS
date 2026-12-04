import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AuditLog, Counter, Donation, EmailLog, Media, Receipt } from '../src/models/index.js';
import { api, configurePayments, createCampaign, donationFields, jpg, pdf, png, staffSession, startDatabase, stopDatabase, submitDonation, v1 } from './helpers.js';
import { getOrganization } from '../src/services/settings.js';

let admin;
let manager;
beforeAll(async () => {
  await startDatabase();
  await configurePayments();
  admin = await staffSession('super-admin');
  manager = await staffSession('project-manager');
});
afterAll(stopDatabase);

const created = async (overrides, options) => {
  const res = await submitDonation(overrides, options);
  expect(res.status, res.body.message).toBe(201);
  return Donation.findOne({ donationReferenceId: res.body.data.reference });
};
const verify = (id, session = admin) => session.post(`/donations/manage/${id}/verify`).send({ confirm: true });
const raised = async (campaign) => (await api().get(v1(`/campaigns/${campaign.slug}`)).expect(200)).body.data.campaign.raisedAmount;

describe('submitting a donation', () => {
  it('is always pending, acknowledged by email and never given a receipt', async () => {
    const donation = await created({ donorEmail: 'pending@example.org' });
    expect(donation.status).toBe('Pending Verification');
    expect(await Receipt.countDocuments({ donation: donation._id })).toBe(0);
    await expect.poll(() => EmailLog.findOne({ to: 'pending@example.org', template: 'donation-submitted' })).toBeTruthy();
    const mail = await EmailLog.findOne({ to: 'pending@example.org' });
    expect(mail.status).toBe('logged');
    expect(mail.html).toMatch(/not a receipt/);
  });

  it('refuses fields that would set verification state', async () => {
    for (const extra of [{ status: 'Verified' }, { verifiedAt: new Date().toISOString() }, { receipt: 'abc' }]) {
      const res = await submitDonation(extra);
      expect(res.status).toBe(400);
    }
  });

  it('requires consent, payment proof, a valid amount and a past date', async () => {
    expect((await submitDonation({ consent: 'false' })).status).toBe(400);
    expect((await submitDonation({}, { proof: null })).status).toBe(400);
    expect((await submitDonation({ amount: '-5' })).status).toBe(400);
    expect((await submitDonation({ amount: '50' })).body.message).toMatch(/minimum/i);
    expect((await submitDonation({ transactionDate: '2099-01-01' })).status).toBe(400);
    expect((await submitDonation({ donationPurpose: 'Something invented' })).status).toBe(400);
    expect((await submitDonation({ website: 'http://spam.example' })).status).toBe(400);
  });

  it('checks the real file type and keeps the proof private', async () => {
    const fake = await submitDonation({}, { proof: Buffer.from('<script>alert(1)</script>'), filename: 'proof.png' });
    expect(fake.status).toBe(400);
    const mismatched = await submitDonation({}, { proof: await jpg(), filename: 'proof.png' });
    expect(mismatched.status).toBe(400);
    const donation = await created({}, { proof: pdf(), filename: 'statement.pdf' });
    const media = await Media.findById(donation.paymentScreenshot);
    expect(media.visibility).toBe('private');
    await api().get(v1(`/media/${media._id}/content`)).expect(403);
    await manager.get(`/media/${media._id}/content`).expect(403);
    await admin.get(`/media/${media._id}/content`).expect(200).expect('Cache-Control', 'private, no-store');
  });

  it('blocks the same transaction reference twice, however it is formatted', async () => {
    await created({ transactionReference: 'AXIS-123 456' });
    const again = await submitDonation({ transactionReference: 'axis123456' });
    expect(again.status).toBe(409);
  });

  it('lets only one of two simultaneous identical submissions through', async () => {
    const results = await Promise.all([submitDonation({ transactionReference: 'RACE999999' }), submitDonation({ transactionReference: 'RACE999999' })]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await Donation.countDocuments({ transactionReference: 'RACE999999' })).toBe(1);
    expect(await Media.countDocuments({ purpose: 'donation-proof' })).toBe(await Donation.countDocuments({ paymentScreenshot: { $ne: null } }));
  });

  it('encrypts the PAN and returns it only through an audited route', async () => {
    const donation = await created({ pan: 'abcde1234f' });
    const raw = await Donation.collection.findOne({ _id: donation._id });
    expect(raw.panEncrypted).not.toContain('ABCDE1234F');
    expect(raw.panMasked).toBe('XXXXXX234F');
    const detail = await admin.get(`/donations/manage/${donation._id}`).expect(200);
    expect(JSON.stringify(detail.body)).not.toContain('ABCDE1234F');
    expect(detail.body.data.donation).not.toHaveProperty('panEncrypted');
    const shown = await admin.get(`/donations/manage/${donation._id}/pan`).expect(200);
    expect(shown.body.data.pan).toBe('ABCDE1234F');
    expect(await AuditLog.exists({ action: 'view-pan', resourceId: String(donation._id) })).toBeTruthy();
    await manager.get(`/donations/manage/${donation._id}/pan`).expect(403);
  });

  it('takes the package price from the database', async () => {
    const campaign = await createCampaign();
    const pack = await admin.post('/packages/manage').send({ name: 'Kit', unitAmount: 250, campaign: String(campaign._id) }).expect(201);
    const wrong = await submitDonation({ campaign: String(campaign._id), packageId: pack.body.data._id, quantity: '4', amount: '500' });
    expect(wrong.status).toBe(400);
    const donation = await created({ campaign: String(campaign._id), packageId: pack.body.data._id, quantity: '4', amount: '1000' });
    expect(donation.package.quantity).toBe(4);
    const other = await createCampaign();
    expect((await submitDonation({ campaign: String(other._id), packageId: pack.body.data._id, quantity: '1', amount: '250' })).status).toBe(400);
  });

  it('refuses campaigns that are not accepting donations', async () => {
    for (const overrides of [{ status: 'Draft' }, { status: 'Paused' }, { status: 'Completed' }, { endDate: new Date(Date.now() - 5 * 86400000) }]) {
      const campaign = await createCampaign(overrides);
      expect((await submitDonation({ campaign: String(campaign._id) })).status).toBe(400);
    }
  });

  it('hides payment methods that are not configured', async () => {
    const org = await getOrganization();
    const upi = org.donation.upiId;
    org.set('donation.upiId', '');
    await org.save();
    expect((await submitDonation({ paymentMethod: 'UPI' })).status).toBe(400);
    const details = await api().get(v1('/donations/payment-details')).expect(200);
    expect(details.body.data.upi).toBeNull();
    org.set('donation.upiId', upi);
    await org.save();
  });
});

describe('verification and receipts', () => {
  it('counts money only after verification and issues exactly one receipt', async () => {
    const campaign = await createCampaign();
    const donation = await created({ campaign: String(campaign._id), amount: '1500', donorEmail: 'verified@example.org' });
    expect(await raised(campaign)).toBe(0);

    await verify(donation._id, manager).expect(403);
    await admin.post(`/donations/manage/${donation._id}/verify`).send({}).expect(400);
    const res = await verify(donation._id).expect(200);
    expect(res.body.data.receipt.receiptNumber).toMatch(/^RCPT-\d{4}-\d{2}-\d{5}-[A-Z0-9]{5}$/);
    expect(res.body.data.emailStatus).toBe('logged');
    await verify(donation._id).expect(409);

    expect(await raised(campaign)).toBe(1500);
    expect(await Receipt.countDocuments({ donation: donation._id })).toBe(1);
    expect(await EmailLog.exists({ to: 'verified@example.org', template: 'receipt', status: 'logged' })).toBeTruthy();
    expect(await AuditLog.exists({ action: 'verify', resourceId: String(donation._id) })).toBeTruthy();
  });

  it('creates one receipt when several people verify at the same moment', async () => {
    const donation = await created({});
    const results = await Promise.all([verify(donation._id), verify(donation._id), verify(donation._id)]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409, 409]);
    expect(await Receipt.countDocuments({ donation: donation._id })).toBe(1);
  });

  it('numbers receipts without duplicates under load', async () => {
    const donations = await Promise.all(Array.from({ length: 5 }, () => created({})));
    const results = await Promise.all(donations.map((d) => verify(d._id)));
    expect(results.every((r) => r.status === 200)).toBe(true);
    const numbers = results.map((r) => r.body.data.receipt.receiptNumber.split('-')[3]);
    expect(new Set(numbers).size).toBe(5);
    expect(await Counter.countDocuments({ _id: /^receipt-/ })).toBe(1);
  });

  it('serves the PDF only to permitted staff or a valid signed link', async () => {
    const donation = await created({ donorEmail: 'pdf@example.org' });
    const { body } = await verify(donation._id).expect(200);
    const { _id: id, receiptNumber } = body.data.receipt;

    await api().get(v1(`/receipts/${id}/download`)).expect(403);
    await api().get(v1(`/receipts/${id}/download?token=9999999999.forged`)).expect(403);
    await manager.get(`/receipts/${id}/download`).expect(403);
    const file = await admin.get(`/receipts/${id}/download`).buffer(true).parse(binary).expect(200);
    expect(file.body.subarray(0, 5).toString()).toBe('%PDF-');

    const lookup = await api().post(v1('/donations/lookup')).send({ reference: donation.donationReferenceId, email: 'pdf@example.org' }).expect(200);
    await api().get(lookup.body.data.receipt.downloadUrl).expect(200).expect('Content-Type', 'application/pdf');
    await api().post(v1('/donations/lookup')).send({ reference: donation.donationReferenceId, email: 'someone@example.org' }).expect(404);

    const check = await api().get(v1(`/receipts/verify/${receiptNumber}`)).expect(200);
    expect(check.body.data).toMatchObject({ valid: true, amount: 500 });
    expect(check.body.data.donorName).toMatch(/^M•+ I•+$/);
    expect(JSON.stringify(check.body)).not.toContain('pdf@example.org');
  });

  it('prints tax wording only when the Super Admin has configured it', async () => {
    await admin.patch('/organization/manage').send({ tax: { enabled80G: true, statement: '', approvalNumber: '' } }).expect(400);
    const first = await verify((await created({}))._id).expect(200);
    expect(first.body.data.receipt.snapshot.tax).toBeNull();
    await admin.patch('/organization/manage').send({ tax: { enabled80G: true, statement: 'Eligible under section 80G (test).', approvalNumber: 'TEST-80G' } }).expect(200);
    const second = await verify((await created({}))._id).expect(200);
    expect(second.body.data.receipt.snapshot.tax.approvalNumber).toBe('TEST-80G');
    await admin.patch('/organization/manage').send({ tax: { enabled80G: false, statement: '', approvalNumber: '' } }).expect(200);
  });

  it('cancels, reissues, regenerates and resends with a reason', async () => {
    const donation = await created({ donorEmail: 'cycle@example.org' });
    const { body } = await verify(donation._id).expect(200);
    const id = body.data.receipt._id;
    await admin.post(`/receipts/manage/${id}/cancel`).send({ confirm: true, reason: 'short' }).expect(400);
    await admin.post(`/receipts/manage/${id}/regenerate`).expect(200);
    await admin.post(`/receipts/manage/${id}/resend`).expect(200);
    await manager.post(`/receipts/manage/${id}/cancel`).send({ confirm: true, reason: 'Not allowed to do this' }).expect(403);
    await admin.post('/receipts/manage/reissue').send({ donationId: String(donation._id) }).expect(409);
    await admin.post(`/receipts/manage/${id}/cancel`).send({ confirm: true, reason: 'Issued with a wrong name' }).expect(200);
    const check = await api().get(v1(`/receipts/verify/${body.data.receipt.receiptNumber}`)).expect(200);
    expect(check.body.data.valid).toBe(false);
    await admin.post(`/receipts/manage/${id}/resend`).expect(400);
    const replacement = await admin.post('/receipts/manage/reissue').send({ donationId: String(donation._id) });
    expect([200, 201]).toContain(replacement.status);
    expect(await Receipt.countDocuments({ donation: donation._id })).toBe(2);
    expect(await Receipt.countDocuments({ donation: donation._id, active: true })).toBe(1);
  });
});

describe('rejection and reversal', () => {
  it('never counts a rejected donation and frees the reference for resubmission', async () => {
    const campaign = await createCampaign();
    const donation = await created({ campaign: String(campaign._id), transactionReference: 'REJECT0001', donorEmail: 'rejected@example.org' });
    await admin.post(`/donations/manage/${donation._id}/reject`).send({ confirm: true }).expect(400);
    await admin.post(`/donations/manage/${donation._id}/reject`).send({ confirm: true, reason: 'No matching credit found' }).expect(200);
    await verify(donation._id).expect(409);
    expect(await raised(campaign)).toBe(0);
    expect(await Receipt.countDocuments({ donation: donation._id })).toBe(0);
    expect(await EmailLog.exists({ to: 'rejected@example.org', template: 'donation-rejected' })).toBeTruthy();
    await created({ campaign: String(campaign._id), transactionReference: 'REJECT0001' });
  });

  it('lets only the Super Admin reverse, cancelling the receipt and lowering totals', async () => {
    const campaign = await createCampaign();
    const donation = await created({ campaign: String(campaign._id), amount: '800' });
    await verify(donation._id).expect(200);
    expect(await raised(campaign)).toBe(800);
    await manager.post(`/donations/manage/${donation._id}/reverse`).send({ confirm: true, reason: 'Verified against the wrong entry' }).expect(403);
    await admin.post(`/donations/manage/${donation._id}/reverse`).send({ confirm: true, reason: 'Verified against the wrong entry' }).expect(200);
    expect(await raised(campaign)).toBe(0);
    expect(await Receipt.countDocuments({ donation: donation._id, active: true })).toBe(0);
  });

  it('has no route that deletes a donation or a receipt', async () => {
    const donation = await created({});
    await admin.delete(`/donations/manage/${donation._id}`).expect(404);
    await admin.delete(`/receipts/manage/${donation._id}`).expect(404);
  });
});

describe('lists, offline entries and donor history', () => {
  it('filters, searches, paginates and totals', async () => {
    await created({ donorName: 'Zubin Unique', amount: '4321' });
    const res = await admin.get('/donations/manage?search=zubin&min=4000&max=5000&limit=1').expect(200);
    expect(res.body.meta.total).toBe(1);
    expect(res.body.meta.totals[0]).toMatchObject({ amount: 4321, count: 1 });
    await admin.get('/donations/manage?from=not-a-date').expect(400);
    const donors = await admin.get('/donations/manage/donors?search=zubin').expect(200);
    expect(donors.body.data[0]).toMatchObject({ name: 'Zubin Unique', verifiedAmount: 0 });
  });

  it('records an offline donation and can verify it at once', async () => {
    const fields = donationFields({ donorEmail: '', donorPhone: '', verifyNow: 'true', paymentMethod: 'Bank Transfer' });
    delete fields.consent;
    const req = admin.post('/donations/manage/offline');
    for (const [k, value] of Object.entries(fields)) req.field(k, value);
    const res = await req.expect(201);
    expect(res.body.data.donation.status).toBe('Verified');
    expect(res.body.data.receipt.emailStatus).toBe('not-applicable');
  });

  it('shows signed-in donors only their own history, after email confirmation', async () => {
    const { createAccount, signIn } = await import('./helpers.js');
    const unverified = await signIn(await createAccount({ email: 'history@example.org', isEmailVerified: false }));
    await created({ donorEmail: 'history@example.org' });
    const before = await unverified.get('/donations/mine').expect(200);
    expect(before.body.data).toEqual({ emailVerified: false, donations: [] });
    const { User } = await import('../src/models/index.js');
    await User.updateOne({ email: 'history@example.org' }, { isEmailVerified: true });
    const after = await unverified.get('/donations/mine').expect(200);
    expect(after.body.data.donations).toHaveLength(1);
    expect(after.body.data.donations[0]).not.toHaveProperty('donorEmail');
  });

  it('ignores a screenshot as evidence of verification', async () => {
    const donation = await created({}, { proof: await png(800, 1200) });
    expect(donation.status).toBe('Pending Verification');
  });
});

function binary(res, done) {
  const chunks = [];
  res.on('data', (c) => chunks.push(c));
  res.on('end', () => done(null, Buffer.concat(chunks)));
}
