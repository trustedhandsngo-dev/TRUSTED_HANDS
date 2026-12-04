import { Router } from 'express';
import { z } from 'zod';
import { Donation, Campaign, Volunteer, VolunteerApplication, VolunteerTask, Event, EventRegistration, Inquiry, AuditLog, Receipt, User, News, Report, Backup } from '../models/index.js';
import { REPORTS, canRun, toCsv, toXlsx, toPdf } from '../services/reports.js';
import { runBackup, testRestore, removeBackup, backupStream, backupPath } from '../services/backup.js';
import { getOrganization } from '../services/settings.js';
import { audit } from '../services/audit.js';
import { staff } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { limiter } from '../middleware/security.js';
import { DONATION_STATUS as S } from '../config/constants.js';
import { hasPermission, hasAny } from '../config/permissions.js';
import { allOf, paginate, parsePaging, pickFilters, dateRange, searchFilter } from '../utils/query.js';
import { ok, created, paged } from '../utils/respond.js';
import { badRequest, forbidden, notFound } from '../utils/ApiError.js';
import { idParam } from '../validators/common.js';
import { access } from 'node:fs/promises';

const TZ = 'Asia/Kolkata';

export function overviewRange(query, now = new Date()) {
  const days = { '7d': 7, '30d': 30, '90d': 90 }[query.range];
  if (days) return { from: new Date(now - days * 86400000), to: now, key: query.range };
  if (query.range === 'custom') {
    const filter = dateRange(query, 'd').d;
    if (!filter?.$gte || !filter?.$lte) throw badRequest('Choose both start and end dates');
    if (filter.$gte > filter.$lte) throw badRequest('The start date is after the end date');
    return { from: filter.$gte, to: filter.$lte, key: 'custom' };
  }
  const year = new Date(now.getTime() + 19800000).getUTCFullYear();
  return { from: new Date(`${year}-01-01T00:00:00+05:30`), to: now, key: 'year' };
}

export const adminRoutes = Router();
adminRoutes.use(...staff());

adminRoutes.get('/overview', ...staff('overview.view'), async (req, res) => {
  const range = overviewRange(req.query);
  const between = { $gte: range.from, $lte: range.to };
  const format = (range.to - range.from) / 86400000 <= 92 ? '%Y-%m-%d' : '%Y-%m';
  const bucket = (field) => ({ $dateToString: { format, date: field, timezone: TZ } });
  const out = { range, cards: {}, charts: {} };
  const can = (...p) => hasAny(req.user, ...p);
  const jobs = [];

  if (can('donations.view', 'reports.donations')) {
    jobs.push((async () => {
      const [status, timeline, campaigns] = await Promise.all([
        Donation.aggregate([{ $match: { submittedAt: between } }, { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$amount' } } }]),
        Donation.aggregate([{ $match: { submittedAt: between } }, { $group: { _id: bucket('$submittedAt'), verified: { $sum: { $cond: [{ $eq: ['$status', S.VERIFIED] }, '$amount', 0] } }, pending: { $sum: { $cond: [{ $eq: ['$status', S.PENDING] }, '$amount', 0] } } } }, { $sort: { _id: 1 } }]),
        Donation.aggregate([{ $match: { submittedAt: between, status: S.VERIFIED, campaign: { $ne: null } } }, { $group: { _id: '$campaign', amount: { $sum: '$amount' } } }, { $sort: { amount: -1 } }, { $limit: 8 }, { $lookup: { from: 'campaigns', localField: '_id', foreignField: '_id', as: 'c' } }]),
      ]);
      const by = Object.fromEntries(status.map((s) => [s._id, s]));
      out.cards.donations = {
        submitted: status.reduce((n, s) => n + s.count, 0),
        verified: { count: by[S.VERIFIED]?.count ?? 0, amount: by[S.VERIFIED]?.amount ?? 0 },
        pending: { count: by[S.PENDING]?.count ?? 0, amount: by[S.PENDING]?.amount ?? 0 },
        rejected: { count: by[S.REJECTED]?.count ?? 0, amount: by[S.REJECTED]?.amount ?? 0 },
        awaitingAllTime: await Donation.countDocuments({ status: S.PENDING }),
      };
      out.charts.donations = timeline.map((r) => ({ period: r._id, verified: r.verified, pending: r.pending }));
      out.charts.campaigns = campaigns.map((r) => ({ name: r.c[0]?.title ?? 'Campaign', amount: r.amount }));
      out.containsSampleData = Boolean(await Donation.exists({ isSample: true }));
    })());
  }
  if (can('campaigns.view', 'reports.campaigns')) {
    jobs.push(Campaign.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]).then((rows) => {
      const by = Object.fromEntries(rows.map((r) => [r._id, r.n]));
      out.cards.campaigns = { active: by.Published ?? 0, published: (by.Published ?? 0) + (by.Paused ?? 0) + (by.Completed ?? 0), completed: by.Completed ?? 0, draft: by.Draft ?? 0 };
    }));
  }
  if (can('volunteers.view', 'applications.view', 'reports.volunteers')) {
    jobs.push(Promise.all([
      Volunteer.countDocuments(), Volunteer.countDocuments({ status: 'Active' }), VolunteerApplication.countDocuments({ status: { $in: ['Pending', 'Under Review'] } }),
      VolunteerApplication.aggregate([{ $match: { submittedAt: between } }, { $group: { _id: bucket('$submittedAt'), applications: { $sum: 1 }, approved: { $sum: { $cond: [{ $eq: ['$status', 'Approved'] }, 1, 0] } } } }, { $sort: { _id: 1 } }]),
    ]).then(([total, active, pending, rows]) => {
      out.cards.volunteers = { total, active, pendingApplications: pending };
      out.charts.volunteers = rows.map((r) => ({ period: r._id, applications: r.applications, approved: r.approved }));
    }));
  }
  if (can('events.view', 'reports.events')) {
    jobs.push(Promise.all([
      Event.countDocuments(), Event.countDocuments({ status: 'Scheduled', startDate: { $gte: new Date() } }),
      EventRegistration.countDocuments({ registrationDate: between, registrationStatus: 'Confirmed' }),
      EventRegistration.aggregate([{ $match: { registrationDate: between, registrationStatus: 'Confirmed' } }, { $group: { _id: bucket('$registrationDate'), registrations: { $sum: 1 }, attended: { $sum: { $cond: [{ $eq: ['$attendanceStatus', 'Attended'] }, 1, 0] } } } }, { $sort: { _id: 1 } }]),
    ]).then(([total, upcoming, registrations, rows]) => {
      out.cards.events = { total, upcoming, registrations };
      out.charts.events = rows.map((r) => ({ period: r._id, registrations: r.registrations, attended: r.attended }));
    }));
  }
  if (can('inquiries.view')) {
    jobs.push(Promise.all([Inquiry.countDocuments({ createdAt: between }), Inquiry.countDocuments({ status: 'New' })]).then(([total, fresh]) => { out.cards.inquiries = { total, new: fresh }; }));
  }
  await Promise.all(jobs);
  // People without audit access see only their own recent actions.
  out.activity = await AuditLog.find(can('audit.view') ? {} : { actor: req.user._id }).sort('-createdAt').limit(10).select('actorName action resource createdAt');
  return ok(res, out);
});

adminRoutes.get('/notifications', async (req, res) => {
  const sources = [
    ['donations.verify', Donation, { status: S.PENDING }, 'donation(s) waiting for verification', '/admin/donations?status=Pending%20Verification'],
    ['applications.view', VolunteerApplication, { status: 'Pending' }, 'new volunteer application(s)', '/admin/volunteer-applications?status=Pending'],
    ['inquiries.view', Inquiry, { status: 'New' }, 'new inquiry(ies)', '/admin/inquiries?status=New'],
    ['tasks.view', VolunteerTask, { status: 'Submitted' }, 'task(s) awaiting review', '/admin/tasks?status=Submitted'],
    ['receipts.view', Receipt, { active: true, emailStatus: 'failed' }, 'receipt email(s) failed', '/admin/receipts?emailStatus=failed'],
  ];
  const rows = await Promise.all(sources.filter(([p]) => hasPermission(req.user, p)).map(async ([, model, filter, label, url]) => ({ count: await model.countDocuments(filter), label, url })));
  return ok(res, rows.filter((r) => r.count));
});

adminRoutes.get('/search', limiter({ limit: 200 }), async (req, res) => {
  const term = String(req.query.q ?? '').trim();
  if (term.length < 2) return ok(res, []);
  const sources = [
    ['donations.view', Donation, ['donationReferenceId', 'donorName', 'donorEmail', 'transactionReference'], 'Donation', (d) => [`${d.donorName} · ₹${d.amount}`, `/admin/donations/${d._id}`]],
    ['receipts.view', Receipt, ['receiptNumber', 'donorName'], 'Receipt', (d) => [d.receiptNumber, `/admin/receipts?search=${encodeURIComponent(d.receiptNumber)}`]],
    ['campaigns.view', Campaign, ['title'], 'Campaign', (d) => [d.title, `/admin/campaigns?search=${encodeURIComponent(d.title)}`]],
    ['volunteers.view', Volunteer, ['fullName', 'email'], 'Volunteer', (d) => [d.fullName, `/admin/volunteers/${d._id}`]],
    ['events.view', Event, ['title'], 'Event', (d) => [d.title, `/admin/events?search=${encodeURIComponent(d.title)}`]],
    ['news.manage', News, ['title'], 'Article', (d) => [d.title, `/admin/news?search=${encodeURIComponent(d.title)}`]],
    ['inquiries.view', Inquiry, ['name', 'email', 'subject'], 'Inquiry', (d) => [`${d.name}: ${d.subject}`, `/admin/inquiries/${d._id}`]],
    ['users.manage', User, ['name', 'email'], 'Account', (d) => [d.name, `/admin/users?search=${encodeURIComponent(d.email)}`]],
  ];
  const found = await Promise.all(sources.filter(([p]) => hasPermission(req.user, p)).map(async ([, model, fields, type, show]) => {
    const rows = await model.find(allOf(searchFilter(term, fields), model === User ? { userType: 'staff' } : {})).limit(5);
    return rows.map((r) => { const [label, url] = show(r); return { type, label, url }; });
  }));
  return ok(res, found.flat());
});

/* ---------- reports ---------- */
export const reportRoutes = Router();
reportRoutes.use(...staff('reports.donations', 'reports.campaigns', 'reports.volunteers', 'reports.events', 'reports.inquiries', 'subscribers.manage'));
const reportFor = (req) => {
  const report = Object.hasOwn(REPORTS, req.params.type) ? REPORTS[req.params.type] : null;
  if (!report) throw notFound('Report');
  if (!canRun(req.user, report)) throw forbidden('You are not allowed to run this report');
  return report;
};
reportRoutes.get('/types', (req, res) => ok(res, Object.entries(REPORTS).filter(([, r]) => canRun(req.user, r)).map(([key, r]) => ({ key, title: r.title }))));
reportRoutes.get('/history', async (req, res) => {
  const filter = hasPermission(req.user, 'audit.view') ? {} : { generatedBy: req.user._id };
  return paged(res, await paginate(Report, filter, parsePaging(req.query), { populate: { path: 'generatedBy', select: 'name' } }));
});
reportRoutes.get('/:type', async (req, res) => {
  const report = reportFor(req);
  const rows = await report.rows(req.query, req.user);
  const paging = parsePaging(req.query, { defaultLimit: 25 });
  return ok(res, { title: report.title, columns: report.columns.map(({ key, label }) => ({ key, label })), rows: rows.slice(paging.skip, paging.skip + paging.limit), meta: { page: paging.page, limit: paging.limit, total: rows.length, pages: Math.max(1, Math.ceil(rows.length / paging.limit)) } });
});
const MIME = { csv: 'text/csv; charset=utf-8', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', pdf: 'application/pdf' };
reportRoutes.get('/:type/export', limiter({ limit: 60 }), async (req, res) => {
  const report = reportFor(req);
  const format = String(req.query.format ?? 'csv');
  if (!Object.hasOwn(MIME, format)) throw badRequest('Choose csv, xlsx or pdf');
  const rows = await report.rows(req.query, req.user);
  const columns = report.columns;
  const body = format === 'csv' ? Buffer.from(toCsv(columns, rows)) : format === 'xlsx' ? await toXlsx(report.title, columns, rows) : await toPdf(report.title, columns, rows, (await getOrganization()).name);
  const fileName = `${req.params.type}-${new Date().toISOString().slice(0, 10)}.${format}`;
  const { format: _f, ...filters } = req.query;
  await Report.create({ type: req.params.type, format, filters, rowCount: rows.length, fileName, generatedBy: req.user._id });
  await audit(req, 'export', 'report', req.params.type, { metadata: { format, rows: rows.length } });
  res.set({ 'Content-Type': MIME[format], 'Content-Disposition': `attachment; filename="${fileName}"`, 'Cache-Control': 'private, no-store' });
  return res.send(body);
});

/* ---------- audit logs ---------- */
export const auditRoutes = Router();
auditRoutes.use(...staff('audit.view'));
auditRoutes.get('/', async (req, res) => {
  const filter = allOf(pickFilters(req.query, { actor: 'id', action: 'string', resource: 'string' }), dateRange(req.query), searchFilter(req.query.search, ['actorName', 'resourceId']));
  const result = await paginate(AuditLog, filter, parsePaging(req.query, { defaultLimit: 30 }));
  const [actions, resources, actors] = await Promise.all([AuditLog.distinct('action'), AuditLog.distinct('resource'), User.find({ userType: 'staff' }).select('name').sort('name')]);
  return paged(res, { ...result, meta: { ...result.meta, actions: actions.sort(), resources: resources.sort(), actors } });
});

/* ---------- backups ---------- */
export const backupRoutes = Router();
backupRoutes.use(...staff('backups.manage'));
const findBackup = async (id) => {
  const record = await Backup.findById(id);
  if (!record) throw notFound('Backup');
  return record;
};
backupRoutes.get('/', async (req, res) => paged(res, await paginate(Backup, {}, parsePaging(req.query), { populate: { path: 'createdBy', select: 'name' } })));
backupRoutes.post('/', limiter({ limit: 10 }), async (req, res) => {
  const record = await runBackup({ userId: req.user._id });
  await audit(req, 'backup', 'backup', record._id, { metadata: { status: record.status } });
  if (record.status === 'failed') return res.status(500).json({ success: false, message: `Backup failed: ${record.error}` });
  return created(res, record, record.error || 'Backup completed');
});
backupRoutes.post('/:id/restore-test', validate({ params: idParam }), async (req, res) => {
  const record = await findBackup(req.params.id);
  const result = await testRestore(record);
  await audit(req, 'restore-test', 'backup', record._id, { metadata: result });
  return ok(res, result, result.passed ? 'Restore test passed' : `Restore test failed: ${result.detail}`);
});
backupRoutes.get('/:id/download', validate({ params: idParam }), async (req, res) => {
  const record = await findBackup(req.params.id);
  await access(backupPath(record.fileName)).catch(() => { throw notFound('The backup file on this server'); });
  await audit(req, 'download', 'backup', record._id);
  res.set({ 'Content-Type': 'application/octet-stream', 'Content-Disposition': `attachment; filename="${record.fileName}"`, 'Cache-Control': 'private, no-store' });
  backupStream(record).pipe(res);
});
backupRoutes.delete('/:id', validate({ params: idParam, body: z.strictObject({}).optional() }), async (req, res) => {
  const record = await findBackup(req.params.id);
  await removeBackup(record);
  await audit(req, 'delete', 'backup', record._id, { before: { fileName: record.fileName } });
  return ok(res, {}, 'Backup deleted');
});
