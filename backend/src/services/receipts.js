import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { Receipt, Counter, Media } from '../models/index.js';
import { renderReceiptPdf } from '../templates/receiptPdf.js';
import { createMedia, deleteMedia } from './media.js';
import { storage } from './storage.js';
import { getOrganization } from './settings.js';
import { sendEmail, notifyStaff, siteUrl } from './email.js';
import { signLink, randomToken } from '../utils/crypto.js';
import { logger } from '../utils/logger.js';

/** Indian financial year label, for example "2026-27". */
export function financialYear(date = new Date()) {
  const ist = new Date(date.getTime() + 5.5 * 3600000);
  const start = ist.getUTCMonth() >= 3 ? ist.getUTCFullYear() : ist.getUTCFullYear() - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
}

export const ensureCounter = (id) => Counter.updateOne({ _id: id }, { $setOnInsert: { seq: 0 } }, { upsert: true }).catch((e) => { if (e.code !== 11000) throw e; });

/** Creates the receipt record inside the caller's transaction, snapshotting everything printed on it. */
export async function issueReceipt(donation, { userId, session, campaignTitle, organisation }) {
  const year = financialYear();
  const counter = await Counter.findOneAndUpdate({ _id: `receipt-${year}` }, { $inc: { seq: 1 } }, { session, upsert: true, returnDocument: 'after' });
  const prefix = (organisation.receipt?.prefix || 'RCPT').replace(/[^A-Za-z0-9]/g, '').toUpperCase() || 'RCPT';
  // The random suffix keeps public verification addresses unguessable.
  const suffix = randomToken(6).replace(/[^A-Za-z0-9]/g, '').toUpperCase().padEnd(5, 'X').slice(0, 5);
  const receiptNumber = `${prefix}-${year}-${String(counter.seq).padStart(5, '0')}-${suffix}`;
  const tax = organisation.tax?.enabled80G && organisation.tax.statement
    ? { statement: organisation.tax.statement, approvalNumber: organisation.tax.approvalNumber }
    : null;
  const [receipt] = await Receipt.create([{
    receiptNumber,
    donation: donation._id,
    donorName: donation.donorName,
    donorEmail: donation.donorEmail,
    amount: donation.amount,
    campaign: donation.campaign,
    paymentMethod: donation.paymentMethod,
    transactionReference: donation.transactionReference,
    verifiedAt: donation.verifiedAt,
    generatedBy: userId,
    emailStatus: donation.donorEmail ? 'pending' : 'not-applicable',
    snapshot: {
      donor: { address: donation.address, panMasked: donation.panMasked },
      purpose: donation.donationPurpose,
      campaignTitle,
      transactionDate: donation.transactionDate,
      donationReferenceId: donation.donationReferenceId,
      isSample: donation.isSample,
      tax,
      organisation: {
        name: organisation.name, address: organisation.address, phone: organisation.phone, email: organisation.email,
        colour: organisation.colors?.primary,
        logo: organisation.logo ? String(organisation.logo._id ?? organisation.logo) : null,
        signature: organisation.receipt?.signature ? String(organisation.receipt.signature._id ?? organisation.receipt.signature) : null,
        signatoryName: organisation.receipt?.signatoryName,
        signatoryTitle: organisation.receipt?.signatoryTitle,
        footerNote: organisation.receipt?.footerNote,
        registrations: (organisation.registrations ?? []).filter((r) => r.visible && r.number).map((r) => ({ label: r.label, number: r.number })),
        verifyUrl: siteUrl(`/donate/receipt/${receiptNumber}`),
      },
    },
    history: [{ action: 'generated', by: userId }],
  }], { session });
  return receipt;
}

async function imageFor(id) {
  if (!id) return null;
  try {
    const media = await Media.findById(id);
    return media ? await sharp(await storage.read(media)).resize({ width: 600, withoutEnlargement: true }).png().toBuffer() : null;
  } catch (error) {
    logger.warn('Receipt image unavailable', { id, error: error.message });
    return null;
  }
}

const asset = (name) => readFile(new URL(`../../assets/${name}`, import.meta.url)).catch(() => null);

export async function buildPdf(receipt) {
  const snap = receipt.snapshot.organisation;
  const current = await getOrganization();
  let { logo } = snap;
  // If the original logo was removed since issue, the current one keeps the receipt branded.
  if (!logo || !(await Media.exists({ _id: logo }))) logo = current.logo;
  // Contact details are always the ones on the website now, so a changed phone or address shows on every PDF.
  const contact = Object.fromEntries(['address', 'phone', 'email'].map((k) => [k, current[k] || snap[k]]));
  const view = { ...receipt.toObject?.() ?? receipt, snapshot: { ...(receipt.snapshot.toObject?.() ?? receipt.snapshot), organisation: { ...(snap.toObject?.() ?? snap), ...contact } } };
  // The official signature bundled with the app is always used. A signature saved in the admin panel
  // (the demonstration data includes a sample one) is only a fallback if the bundled file is missing.
  const signature = (await asset('signature.png')) ?? (await imageFor(snap.signature));
  return renderReceiptPdf(view, { logo: await imageFor(logo), signature, seal: await asset('seal.png'), cancelled: !receipt.active });
}

/** Returns the stored PDF, creating (or recreating) it when it is missing. */
export async function receiptPdf(receipt, { rebuild = false } = {}) {
  const existing = receipt.pdf ? await Media.findById(receipt.pdf) : null;
  if (existing && !rebuild) {
    try { return await storage.read(existing); } catch { /* fall through and rebuild */ }
  }
  const buffer = await buildPdf(receipt);
  const media = await createMedia({ buffer, originalname: `${receipt.receiptNumber}.pdf` }, { purpose: 'receipt' });
  await Receipt.updateOne({ _id: receipt._id }, { pdf: media._id });
  receipt.pdf = media._id;
  if (existing) await deleteMedia(existing);
  return buffer;
}

export const downloadUrl = (receipt, ttlSeconds = 7 * 86400) =>
  `/api/v1/receipts/${receipt._id}/download?token=${signLink('receipt', String(receipt._id), ttlSeconds)}`;

export async function emailReceipt(receipt, userId) {
  if (!receipt.donorEmail) return { status: 'not-applicable' };
  let result;
  try {
    const content = await receiptPdf(receipt);
    result = await sendEmail('receipt', receipt.donorEmail, { name: receipt.donorName, receiptNumber: receipt.receiptNumber, amount: receipt.amount, url: siteUrl(downloadUrl(receipt)) }, [{ name: `${receipt.receiptNumber}.pdf`, content }]);
  } catch (error) {
    result = { status: 'failed', error: error.message.slice(0, 400) };
  }
  await Receipt.updateOne({ _id: receipt._id }, {
    emailStatus: result.status,
    emailError: result.error ?? '',
    ...(result.status === 'sent' && { emailedAt: new Date() }),
    $push: { history: { action: `email-${result.status}`, by: userId } },
  });
  if (result.status === 'failed') {
    await notifyStaff('donations', 'receipts.manage', 'receipt-failed', { receiptNumber: receipt.receiptNumber, error: result.error, url: siteUrl('/admin/receipts') });
  }
  return result;
}
