import { Campaign, Donation, DonationPackage, Receipt } from '../models/index.js';
import { DONATION_STATUS as S } from '../config/constants.js';
import { inTransaction } from '../config/db.js';
import { withUploads } from './media.js';
import { getOrganization, getSetting } from './settings.js';
import { issueReceipt, emailReceipt, receiptPdf, ensureCounter, financialYear } from './receipts.js';
import { sendEmail, notifyStaff, siteUrl } from './email.js';
import { isAccepting } from './campaigns.js';
import { badRequest, conflict, notFound } from '../utils/ApiError.js';
import { encrypt, randomToken } from '../utils/crypto.js';
import { logger } from '../utils/logger.js';

export const transactionKey = (reference) => reference.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
const newReference = () => `DON-${new Date().getFullYear()}-${randomToken(9).replace(/[^A-Za-z0-9]/g, '').toUpperCase().padEnd(8, '7').slice(0, 8)}`;
const duplicate = () => conflict('This transaction reference has already been submitted. Check the status of that donation, or contact us.');

export async function createDonation(input, { file, photo, user, source = 'online' } = {}) {
  const org = await getOrganization();
  const offline = source === 'offline';
  if (!offline) {
    if (input.paymentMethod === 'UPI' && !org.donation?.upiId) throw badRequest('UPI donations are not available at the moment');
    if (input.paymentMethod === 'Bank Transfer' && !org.donation?.bank?.accountNumber) throw badRequest('Bank transfer donations are not available at the moment');
    if (!file) throw badRequest('Attach a screenshot or proof of payment', [{ field: 'screenshot', message: 'Payment proof is required' }]);
  }
  const { purposes } = { purposes: (await getSetting('taxonomies')).donationPurposes };
  if (!purposes.includes(input.donationPurpose)) throw badRequest('Choose a donation purpose from the list', [{ field: 'donationPurpose', message: 'Choose from the list' }]);

  let campaign = null;
  if (input.campaign) {
    campaign = await Campaign.findById(input.campaign);
    if (!campaign || (!offline && !isAccepting(campaign))) throw badRequest('This campaign is not accepting donations', [{ field: 'campaign', message: 'Choose another campaign' }]);
  }

  let chosen;
  let { amount } = input;
  if (input.packageId) {
    const pack = await DonationPackage.findOne({ _id: input.packageId, active: true });
    if (!pack) throw badRequest('That donation package is no longer available');
    if (pack.campaign && String(pack.campaign) !== String(campaign?._id)) throw badRequest('That package belongs to a different campaign');
    const quantity = pack.allowQuantity ? input.quantity ?? 1 : 1;
    // The price comes from the database; a different amount means the form was stale or altered.
    if (Math.abs(pack.unitAmount * quantity - amount) > 0.001) throw badRequest('The package price changed. Please review the amount.');
    amount = pack.unitAmount * quantity;
    chosen = { item: pack._id, name: pack.name, unitAmount: pack.unitAmount, quantity };
  }
  if (!offline && amount < (org.donation?.minimumAmount ?? 1)) throw badRequest(`The minimum donation is ₹${org.donation.minimumAmount}`, [{ field: 'amount', message: 'Below the minimum' }]);

  const key = transactionKey(input.transactionReference);
  if (key.length < 6) throw badRequest('Enter the full transaction reference', [{ field: 'transactionReference', message: 'At least 6 letters or digits' }]);
  if (await Donation.exists({ transactionKey: key })) throw duplicate();

  // A donor who keeps their name private gets no public photo, even if one was sent.
  const donation = await withUploads([
    { file, purpose: 'donation-proof', uploadedBy: user?._id },
    { file: input.isAnonymous ? null : photo, purpose: 'donor-photo', uploadedBy: user?._id },
  ], async ([proof, face]) => {
    const { pan, packageId: _p, quantity: _q, occasionType, honoree, occasionDate, ...fields } = input;
    try {
      return await Donation.create({
        ...fields,
        amount,
        campaign: campaign?._id ?? null,
        package: chosen,
        donationReferenceId: newReference(),
        transactionKey: key,
        panEncrypted: pan ? encrypt(pan) : undefined,
        panMasked: pan ? `XXXXXX${pan.slice(-4)}` : '',
        specialOccasion: { type: occasionType ?? '', honoree, date: occasionDate || undefined },
        paymentScreenshot: proof?._id,
        donorPhoto: face?._id,
        source,
        consentAt: offline ? undefined : new Date(),
        createdBy: offline ? user._id : undefined,
        isSample: false,
      });
    } catch (error) {
      if (error.code === 11000 && error.keyPattern?.transactionKey) throw duplicate();
      throw error;
    }
  });

  if (!offline) {
    // Notifications must not delay or fail the submission.
    Promise.all([
      sendEmail('donation-submitted', donation.donorEmail, { name: donation.donorName, reference: donation.donationReferenceId, amount: donation.amount, purpose: donation.donationPurpose, url: siteUrl(`/donate/confirmation?reference=${donation.donationReferenceId}`) }),
      notifyStaff('donations', 'donations.verify', 'donation-admin', { reference: donation.donationReferenceId, amount: donation.amount, url: siteUrl(`/admin/donations/${donation._id}`) }),
    ]).catch((e) => logger.warn('Donation notification failed', { error: e.message }));
  }
  return donation;
}

async function explainState(id) {
  const current = await Donation.findById(id);
  if (!current) throw notFound('Donation');
  throw conflict(`This donation is already ${current.status.toLowerCase()}`);
}

/** Receipt creation and the status change commit together or not at all. */
export async function verifyDonation(id, { user, note }) {
  const organisation = await getOrganization();
  await ensureCounter(`receipt-${financialYear()}`);
  const { donation, receipt } = await inTransaction(async (session) => {
    const claimed = await Donation.findOneAndUpdate(
      { _id: id, status: S.PENDING },
      { status: S.VERIFIED, verifiedAt: new Date(), verifiedBy: user._id, ...(note && { $push: { internalNotes: { note, by: user._id } } }) },
      { session, returnDocument: 'after' },
    );
    if (!claimed) return explainState(id);
    const campaign = claimed.campaign ? await Campaign.findById(claimed.campaign).session(session) : null;
    const issued = await issueReceipt(claimed, { userId: user._id, session, campaignTitle: campaign?.title ?? '', organisation });
    claimed.receipt = issued._id;
    await claimed.save({ session });
    return { donation: claimed, receipt: issued };
  });

  // The verification is final from here; document or email trouble is reported, not rolled back.
  let pdfError = '';
  try { await receiptPdf(receipt); } catch (error) {
    pdfError = 'The PDF could not be stored. Use Regenerate on the receipt.';
    logger.error('Receipt PDF failed', { receipt: receipt.receiptNumber, error: error.message });
  }
  await sendEmail('donation-verified', donation.donorEmail, { name: donation.donorName, amount: donation.amount, reference: donation.donationReferenceId });
  const email = await emailReceipt(receipt, user._id);
  return { donation, receipt: await Receipt.findById(receipt._id), emailStatus: email.status, pdfError };
}

export async function rejectDonation(id, { user, reason, note }) {
  const donation = await Donation.findOneAndUpdate(
    { _id: id, status: S.PENDING },
    { status: S.REJECTED, rejectedAt: new Date(), rejectedBy: user._id, rejectionReason: reason, $unset: { transactionKey: 1 }, ...(note && { $push: { internalNotes: { note, by: user._id } } }) },
    { returnDocument: 'after' },
  );
  if (!donation) await explainState(id);
  const email = await sendEmail('donation-rejected', donation.donorEmail, { name: donation.donorName, reference: donation.donationReferenceId, reason });
  return { donation, emailStatus: email.status };
}

/** Audited correction of a mistaken verification: the receipt is cancelled and totals drop automatically. */
export async function reverseDonation(id, { user, reason }) {
  const result = await inTransaction(async (session) => {
    const donation = await Donation.findOneAndUpdate(
      { _id: id, status: S.VERIFIED },
      { status: S.REJECTED, rejectedAt: new Date(), rejectedBy: user._id, rejectionReason: reason, reversal: { at: new Date(), by: user._id, reason }, $unset: { transactionKey: 1 } },
      { session, returnDocument: 'after' },
    );
    if (!donation) return explainState(id);
    const receipt = await Receipt.findOneAndUpdate(
      { donation: id, active: true },
      { active: false, cancelledAt: new Date(), cancelledBy: user._id, cancelReason: reason, $push: { history: { action: 'cancelled', by: user._id, detail: reason } } },
      { session, returnDocument: 'after' },
    );
    return { donation, receipt };
  });
  if (result.receipt) {
    await receiptPdf(result.receipt, { rebuild: true }).catch((e) => logger.warn('Cancelled PDF not rebuilt', { error: e.message }));
    await sendEmail('donation-reversed', result.donation.donorEmail, { name: result.donation.donorName, reference: result.donation.donationReferenceId, receiptNumber: result.receipt.receiptNumber, reason });
  }
  return result;
}

/** Issues a replacement for a cancelled receipt of a still-verified donation. */
export async function reissueReceipt(donationId, user) {
  const organisation = await getOrganization();
  await ensureCounter(`receipt-${financialYear()}`);
  const receipt = await inTransaction(async (session) => {
    const donation = await Donation.findOne({ _id: donationId, status: S.VERIFIED }).session(session);
    if (!donation) throw conflict('Receipts can only be issued for verified donations');
    if (await Receipt.exists({ donation: donationId, active: true }).session(session)) throw conflict('This donation already has an active receipt');
    const campaign = donation.campaign ? await Campaign.findById(donation.campaign).session(session) : null;
    const issued = await issueReceipt(donation, { userId: user._id, session, campaignTitle: campaign?.title ?? '', organisation });
    donation.receipt = issued._id;
    await donation.save({ session });
    return issued;
  });
  await receiptPdf(receipt);
  return receipt;
}
