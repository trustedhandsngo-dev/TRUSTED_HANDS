import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { createRequire } from 'node:module';
import { Donation, Campaign, Volunteer, VolunteerApplication, VolunteerTask, Attendance, Event, EventRegistration, Inquiry, Subscriber } from '../models/index.js';
import { donationFilter } from '../routes/donations.js';
import { applicationFilter, volunteerFilter, attendanceFilter } from '../routes/volunteers.js';
import { registrationFilter } from '../routes/events.js';
import { inquiryFilter, subscriberFilter } from '../routes/content.js';
import { totalsByCampaign } from './campaigns.js';
import { dateRange, allOf, pickFilters } from '../utils/query.js';
import { DONATION_STATUS as S } from '../config/constants.js';
import { hasPermission } from '../config/permissions.js';
import { dateTime, longDate } from '../templates/emails.js';

const MAX_ROWS = 20000;
const day = (d) => (d ? longDate(d) : '');
const col = (key, label, width = 18) => ({ key, label, width });

const donationColumns = [col('reference', 'Reference'), col('date', 'Submitted'), col('donor', 'Donor', 24), col('email', 'Email', 28), col('phone', 'Phone'), col('amount', 'Amount (INR)', 14), col('campaign', 'Campaign', 30), col('purpose', 'Purpose', 22), col('method', 'Method', 14), col('utr', 'Transaction ref', 22), col('status', 'Status', 20), col('verified', 'Verified on')];
async function donationRows(query, user, status) {
  const rows = await Donation.find(donationFilter({ ...query, ...(status && { status }) })).sort('-submittedAt').limit(MAX_ROWS).populate({ path: 'campaign', select: 'title' }).lean();
  const full = hasPermission(user, 'donations.view');
  return rows.map((d) => ({
    reference: d.donationReferenceId, date: day(d.submittedAt), amount: d.amount, campaign: d.campaign?.title ?? '', purpose: d.donationPurpose, method: d.paymentMethod, status: d.status, verified: day(d.verifiedAt),
    // Donor identity is included only for people allowed to see donor records.
    donor: full ? d.donorName : d.isAnonymous ? 'Anonymous' : 'Restricted', email: full ? d.donorEmail : '', phone: full ? d.donorPhone : '', utr: full ? d.transactionReference : '',
  }));
}

async function summaryRows(query, period) {
  const format = period === 'year' ? '%Y' : '%Y-%m';
  const rows = await Donation.aggregate([
    { $match: Donation.find(donationFilter(query)).cast() },
    { $group: { _id: { period: { $dateToString: { format, date: '$submittedAt', timezone: 'Asia/Kolkata' } }, status: '$status' }, count: { $sum: 1 }, amount: { $sum: '$amount' } } },
    { $sort: { '_id.period': 1 } },
  ]);
  const map = new Map();
  for (const r of rows) {
    const row = map.get(r._id.period) ?? { period: r._id.period, submitted: 0, verifiedCount: 0, verified: 0, pending: 0, rejected: 0 };
    row.submitted += r.count;
    if (r._id.status === S.VERIFIED) { row.verified = r.amount; row.verifiedCount = r.count; }
    if (r._id.status === S.PENDING) row.pending = r.amount;
    if (r._id.status === S.REJECTED) row.rejected = r.amount;
    map.set(r._id.period, row);
  }
  return [...map.values()];
}
const summaryColumns = [col('period', 'Period'), col('submitted', 'Submissions'), col('verifiedCount', 'Verified count'), col('verified', 'Verified (INR)'), col('pending', 'Pending (INR)'), col('rejected', 'Rejected (INR)')];

export const REPORTS = {
  donations: { title: 'Donation report', permission: 'reports.donations', columns: donationColumns, rows: (q, u) => donationRows(q, u) },
  'donations-verified': { title: 'Verified donations', permission: 'reports.donations', columns: donationColumns, rows: (q, u) => donationRows(q, u, S.VERIFIED) },
  'donations-pending': { title: 'Pending donations', permission: 'reports.donations', columns: donationColumns, rows: (q, u) => donationRows(q, u, S.PENDING) },
  'donations-rejected': { title: 'Rejected donations', permission: 'reports.donations', columns: donationColumns, rows: (q, u) => donationRows(q, u, S.REJECTED) },
  'summary-monthly': { title: 'Monthly summary', permission: 'reports.donations', columns: summaryColumns, rows: (q) => summaryRows(q, 'month') },
  'summary-yearly': { title: 'Yearly summary', permission: 'reports.donations', columns: summaryColumns, rows: (q) => summaryRows(q, 'year') },
  campaigns: {
    title: 'Campaign performance', permission: 'reports.campaigns',
    columns: [col('title', 'Campaign', 36), col('status', 'Status', 14), col('target', 'Target (INR)'), col('raised', 'Verified (INR)'), col('progress', 'Progress %', 12), col('donations', 'Donations', 12), col('start', 'Start'), col('end', 'End')],
    rows: async (q) => {
      const campaigns = await Campaign.find(allOf(pickFilters(q, { status: 'string' }), dateRange(q))).sort('title').limit(MAX_ROWS).lean();
      const totals = await totalsByCampaign(campaigns.map((c) => c._id));
      return campaigns.map((c) => { const t = totals.get(String(c._id)) ?? { raised: 0, donations: 0 }; return { title: c.title, status: c.status, target: c.targetAmount, raised: t.raised, progress: Math.round((t.raised / c.targetAmount) * 1000) / 10, donations: t.donations, start: day(c.startDate), end: day(c.endDate) }; });
    },
  },
  volunteers: {
    title: 'Volunteer list', permission: 'reports.volunteers',
    columns: [col('name', 'Name', 24), col('email', 'Email', 28), col('phone', 'Phone'), col('city', 'City'), col('skills', 'Skills', 36), col('availability', 'Availability'), col('status', 'Status', 12), col('joined', 'Joined')],
    rows: async (q) => (await Volunteer.find(volunteerFilter(q)).sort('fullName').limit(MAX_ROWS).lean()).map((v) => ({ name: v.fullName, email: v.email, phone: v.phone, city: v.city, skills: v.skills.join(', '), availability: v.availability, status: v.status, joined: day(v.joinedAt) })),
  },
  applications: {
    title: 'Volunteer applications', permission: 'reports.volunteers',
    columns: [col('name', 'Name', 24), col('email', 'Email', 28), col('city', 'City'), col('status', 'Status', 14), col('submitted', 'Submitted'), col('approved', 'Approved')],
    rows: async (q) => (await VolunteerApplication.find(applicationFilter(q)).sort('-submittedAt').limit(MAX_ROWS).lean()).map((v) => ({ name: v.fullName, email: v.email, city: v.city, status: v.status, submitted: day(v.submittedAt), approved: day(v.approvedAt) })),
  },
  participation: {
    title: 'Volunteer participation', permission: 'reports.volunteers',
    columns: [col('name', 'Volunteer', 26), col('attended', 'Days attended'), col('absent', 'Absent'), col('tasks', 'Tasks assigned'), col('completed', 'Tasks completed')],
    rows: async (q) => {
      const [people, attendance, tasks] = await Promise.all([
        Volunteer.find(volunteerFilter({ status: q.status })).sort('fullName').limit(MAX_ROWS).lean(),
        Attendance.aggregate([{ $match: Attendance.find(dateRange(q, 'date')).cast() }, { $group: { _id: '$volunteer', attended: { $sum: { $cond: [{ $in: ['$status', ['Present', 'Late']] }, 1, 0] } }, absent: { $sum: { $cond: [{ $eq: ['$status', 'Absent'] }, 1, 0] } } } }]),
        VolunteerTask.aggregate([{ $match: VolunteerTask.find(dateRange(q)).cast() }, { $unwind: '$assignedVolunteers' }, { $group: { _id: '$assignedVolunteers', tasks: { $sum: 1 }, completed: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } } } }]),
      ]);
      const a = new Map(attendance.map((r) => [String(r._id), r]));
      const t = new Map(tasks.map((r) => [String(r._id), r]));
      return people.map((p) => ({ name: p.fullName, attended: a.get(String(p._id))?.attended ?? 0, absent: a.get(String(p._id))?.absent ?? 0, tasks: t.get(String(p._id))?.tasks ?? 0, completed: t.get(String(p._id))?.completed ?? 0 }));
    },
  },
  attendance: {
    title: 'Volunteer attendance', permission: 'reports.volunteers',
    columns: [col('date', 'Date'), col('volunteer', 'Volunteer', 26), col('activity', 'Event or task', 34), col('status', 'Status', 12), col('in', 'Check-in', 22), col('out', 'Check-out', 22), col('notes', 'Notes', 30)],
    rows: async (q) => (await Attendance.find(attendanceFilter(q)).sort('-date').limit(MAX_ROWS).populate([{ path: 'volunteer', select: 'fullName' }, { path: 'event', select: 'title' }, { path: 'task', select: 'title' }]).lean())
      .map((r) => ({ date: day(r.date), volunteer: r.volunteer?.fullName ?? '', activity: r.event?.title ?? r.task?.title ?? '', status: r.status, in: r.checkInTime ? dateTime(r.checkInTime) : '', out: r.checkOutTime ? dateTime(r.checkOutTime) : '', notes: r.notes })),
  },
  events: {
    title: 'Event report', permission: 'reports.events',
    columns: [col('title', 'Event', 36), col('date', 'Date'), col('status', 'Status', 12), col('capacity', 'Capacity', 10), col('registered', 'Registered', 12), col('attended', 'Attended', 12), col('rating', 'Average rating', 14)],
    rows: async (q) => {
      const events = await Event.find(allOf(pickFilters(q, { status: 'string' }), dateRange(q, 'startDate'))).sort('-startDate').limit(MAX_ROWS).lean();
      const stats = await EventRegistration.aggregate([{ $match: { event: { $in: events.map((e) => e._id) }, registrationStatus: 'Confirmed' } }, { $group: { _id: '$event', attended: { $sum: { $cond: [{ $eq: ['$attendanceStatus', 'Attended'] }, 1, 0] } }, rating: { $avg: '$feedback.rating' } } }]);
      const byId = new Map(stats.map((s) => [String(s._id), s]));
      return events.map((e) => ({ title: e.title, date: day(e.startDate), status: e.status, capacity: e.capacity || 'Unlimited', registered: e.registeredCount, attended: byId.get(String(e._id))?.attended ?? 0, rating: byId.get(String(e._id))?.rating?.toFixed(1) ?? '' }));
    },
  },
  registrations: {
    title: 'Event registrations', permission: 'reports.events', alsoRequires: 'registrations.view',
    columns: [col('event', 'Event', 34), col('name', 'Participant', 24), col('email', 'Email', 28), col('phone', 'Phone'), col('status', 'Status', 12), col('attendance', 'Attendance', 14), col('date', 'Registered')],
    rows: async (q) => (await EventRegistration.find(registrationFilter(q)).sort('-registrationDate').limit(MAX_ROWS).populate({ path: 'event', select: 'title' }).lean()).map((r) => ({ event: r.event?.title ?? '', name: r.participantName, email: r.email, phone: r.phone, status: r.registrationStatus, attendance: r.attendanceStatus, date: day(r.registrationDate) })),
  },
  inquiries: {
    title: 'Contact inquiries', permission: 'reports.inquiries',
    columns: [col('date', 'Received'), col('name', 'Name', 24), col('email', 'Email', 28), col('phone', 'Phone'), col('subject', 'Subject', 34), col('status', 'Status', 14), col('message', 'Message', 60)],
    rows: async (q) => (await Inquiry.find(inquiryFilter(q)).sort('-createdAt').limit(MAX_ROWS).lean()).map((r) => ({ date: day(r.createdAt), name: r.name, email: r.email, phone: r.phone, subject: r.subject, status: r.status, message: r.message })),
  },
  subscribers: {
    title: 'Newsletter subscribers', permission: 'subscribers.manage',
    columns: [col('email', 'Email', 32), col('name', 'Name', 24), col('status', 'Status', 14), col('consent', 'Consent date')],
    rows: async (q) => (await Subscriber.find(subscriberFilter(q)).sort('email').limit(MAX_ROWS).lean()).map((r) => ({ email: r.email, name: r.name, status: r.status, consent: day(r.consentAt) })),
  },
};

export const canRun = (user, report) => hasPermission(user, report.permission) && (!report.alsoRequires || hasPermission(user, report.alsoRequires));

/** Cells beginning with a formula character are prefixed so spreadsheets treat them as text. */
export const safeCell = (v) => (typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v);

export function toCsv(columns, rows) {
  const quote = (v) => `"${String(safeCell(v ?? '')).replace(/"/g, '""')}"`;
  return `\uFEFF${[columns.map((c) => quote(c.label)).join(','), ...rows.map((r) => columns.map((c) => quote(r[c.key])).join(','))].join('\r\n')}\r\n`;
}

export async function toXlsx(title, columns, rows) {
  const book = new ExcelJS.Workbook();
  const sheet = book.addWorksheet(title.slice(0, 31), { views: [{ state: 'frozen', ySplit: 1 }] });
  sheet.columns = columns.map((c) => ({ header: c.label, key: c.key, width: c.width }));
  sheet.addRows(rows.map((r) => Object.fromEntries(columns.map((c) => [c.key, safeCell(r[c.key] ?? '')]))));
  sheet.getRow(1).font = { bold: true };
  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } };
  return Buffer.from(await book.xlsx.writeBuffer());
}

const require = createRequire(import.meta.url);
const FONT = require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf');
const BOLD = require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf');
const DEVA = require.resolve('@fontsource/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-400-normal.woff');

export function toPdf(title, columns, rows, organisation) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 28, bufferPages: true });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c)).on('end', () => resolve(Buffer.concat(chunks))).on('error', reject);
    const width = doc.page.width - 56;
    const total = columns.reduce((s, c) => s + c.width, 0);
    const widths = columns.map((c) => (c.width / total) * width);
    const line = (values, bold) => {
      const text = values.map((v) => String(v ?? '').slice(0, 300));
      const fontFor = (t) => (/[ऀ-ॿ]/.test(t) ? DEVA : bold ? BOLD : FONT);
      const height = Math.max(...text.map((t, i) => doc.font(fontFor(t)).fontSize(7).heightOfString(t || ' ', { width: widths[i] - 6 }))) + 6;
      if (doc.y + height > doc.page.height - 40) { doc.addPage(); if (!bold) line(columns.map((c) => c.label), true); }
      const y = doc.y;
      let x = 28;
      if (bold) doc.rect(28, y - 2, width, height).fill('#EEF0E8');
      text.forEach((t, i) => { doc.font(fontFor(t)).fontSize(7).fillColor('#202B26').text(t, x + 3, y + 1, { width: widths[i] - 6 }); x += widths[i]; });
      doc.moveTo(28, y + height - 2).lineTo(28 + width, y + height - 2).lineWidth(0.5).strokeColor('#D9DDD6').stroke();
      doc.x = 28; doc.y = y + height;
    };
    doc.font(BOLD).fontSize(14).fillColor('#174D3C').text(`${organisation} — ${title}`);
    doc.font(FONT).fontSize(8).fillColor('#6B7770').text(`Generated ${dateTime(new Date())} · ${rows.length} row(s)`).moveDown(0.8);
    line(columns.map((c) => c.label), true);
    for (const row of rows.slice(0, 5000)) line(columns.map((c) => row[c.key]), false);
    if (rows.length > 5000) doc.moveDown().text('The PDF shows the first 5,000 rows. Export CSV or Excel for the full data.');
    if (!rows.length) doc.moveDown().fontSize(9).text('No records match the selected filters.');
    doc.end();
  });
}
