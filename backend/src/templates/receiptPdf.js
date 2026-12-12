import { createRequire } from 'node:module';
import PDFDocument from 'pdfkit';
import { rupees, longDate } from './emails.js';

const require = createRequire(import.meta.url);
const font = (p) => require.resolve(p);
const FONTS = {
  regular: font('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  bold: font('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'),
  deva: font('@fontsource/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-400-normal.woff'),
};
const HAS_DEVANAGARI = /[ऀ-ॿ]/;

export function renderReceiptPdf(receipt, { logo, signature, seal, cancelled = false } = {}) {
  const s = receipt.snapshot;
  const org = s.organisation;
  const colour = /^#[0-9a-f]{6}$/i.test(org.colour) ? org.colour : '#174D3C';
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50, info: { Title: `Receipt ${receipt.receiptNumber}`, Author: org.name } });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    const use = (text, bold) => doc.font(HAS_DEVANAGARI.test(text) ? FONTS.deva : bold ? FONTS.bold : FONTS.regular);
    const write = (text, x, y, { size = 10, bold = false, color = '#202B26', ...options } = {}) => {
      const value = String(text ?? '');
      use(value, bold).fontSize(size).fillColor(color).text(value, x, y, options);
      return doc.y;
    };

    doc.rect(0, 0, doc.page.width, 8).fill(colour);
    let textLeft = 50;
    if (logo) {
      doc.image(logo, 50, 34, { fit: [64, 64] });
      textLeft = 128;
    }
    let y = write(org.name, textLeft, 36, { size: 17, bold: true, color: colour, width: 545 - textLeft });
    y = write([org.address, [org.phone, org.email].filter(Boolean).join('  |  ')].filter(Boolean).join('\n'), textLeft, y + 3, { size: 8.5, color: '#6B7770', width: 545 - textLeft });
    y = Math.max(y, 106) + 14;
    doc.moveTo(50, y).lineTo(545, y).strokeColor('#D9DDD6').stroke();

    y = write('DONATION RECEIPT', 50, y + 16, { size: 15, bold: true });
    write(`Receipt no. ${receipt.receiptNumber}`, 50, y + 6, { size: 10 });
    y = write(`Receipt date: ${longDate(receipt.generatedAt)}`, 300, y + 6, { size: 10, width: 245, align: 'right' });

    y += 18;
    doc.rect(50, y, 495, 54).fill('#F3F4EC');
    write('Amount received', 66, y + 10, { size: 9, color: '#6B7770' });
    write(rupees(receipt.amount), 66, y + 24, { size: 19, bold: true, color: colour });
    y += 74;

    const rows = [
      ['Received from', receipt.donorName],
      ['Email', receipt.donorEmail],
      ['Address', s.donor.address],
      ['Donor PAN', s.donor.panMasked],
      ['Towards', [s.purpose, s.campaignTitle].filter(Boolean).join(' — ')],
      ['Donation date', longDate(s.transactionDate)],
      ['Payment method', receipt.paymentMethod],
      ['Transaction reference', receipt.transactionReference],
      ['Donation reference', s.donationReferenceId],
      ['Verified on', longDate(receipt.verifiedAt)],
    ].filter(([, v]) => v);
    for (const [label, value] of rows) {
      write(label, 50, y, { size: 9.5, color: '#6B7770', width: 140 });
      y = write(value, 200, y, { size: 10, width: 345 }) + 7;
      doc.moveTo(50, y - 3).lineTo(545, y - 3).strokeColor('#ECEEE8').stroke();
    }

    if (org.registrations?.length) {
      y = write('Registration details', 50, y + 10, { size: 10, bold: true }) + 3;
      for (const r of org.registrations) y = write(`${r.label}: ${r.number}`, 50, y, { size: 9, width: 495 }) + 1;
    }
    if (s.tax?.statement) {
      y = write('Tax information', 50, y + 10, { size: 10, bold: true }) + 3;
      y = write([s.tax.statement, s.tax.approvalNumber && `Approval number: ${s.tax.approvalNumber}`].filter(Boolean).join('\n'), 50, y, { size: 9, width: 495 });
    }

    y = Math.min(Math.max(y + 24, 640), 665);
    // The signature is written across the seal, like a signed and stamped paper receipt.
    if (seal) doc.image(seal, 445, y - 26, { fit: [80, 80] });
    if (signature) doc.image(signature, 415, y + 2, { fit: [130, 46], align: 'center', valign: 'center' });
    write(org.signatoryName || 'Authorised signatory', 300, y + 58, { size: 10, bold: true, width: 245, align: 'right' });
    if (org.signatoryTitle) write(org.signatoryTitle, 300, doc.y, { size: 9, color: '#6B7770', width: 245, align: 'right' });
    write(org.footerNote || 'This receipt was issued after the payment was verified.', 50, 748, { size: 8, color: '#6B7770', width: 495 });
    if (org.verifyUrl) write(`Verify this receipt: ${org.verifyUrl}`, 50, 772, { size: 8, color: colour, width: 495, lineBreak: false });

    if (s.isSample) write('SAMPLE DEMONSTRATION RECEIPT — NOT A REAL DONATION', 50, 18, { size: 9, bold: true, color: '#A33A2B', width: 495, align: 'center' });
    if (cancelled) {
      doc.save().rotate(-35, { origin: [297, 420] }).opacity(0.28);
      write('CANCELLED', 80, 380, { size: 84, bold: true, color: '#A33A2B', width: 440, align: 'center' });
      doc.restore();
    }
    doc.end();
  });
}
