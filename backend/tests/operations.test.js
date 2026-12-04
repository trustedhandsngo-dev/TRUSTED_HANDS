import { readFile } from 'node:fs/promises';
import mongoose from 'mongoose';
import ExcelJS from 'exceljs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AuditLog, Backup, Campaign, CampaignCategory, Donation, Event, HomeSection, Media, OrganizationInfo, Page, Receipt, Report, User, Volunteer } from '../src/models/index.js';
import { backupPath, openArchive } from '../src/services/backup.js';
import { backupIfDue } from '../src/jobs/scheduler.js';
import { safeCell } from '../src/services/reports.js';
import { seedSample, removeSample, sampleBlocker } from '../seed/run.js';
import { api, createCampaign, staffSession, startDatabase, stopDatabase, v1 } from './helpers.js';

let admin;
let projects;
beforeAll(async () => {
  await startDatabase();
  await seedSample({ activity: true });
  admin = await staffSession('super-admin');
  projects = await staffSession('project-manager');
});
afterAll(stopDatabase);

const binary = (res, done) => { const chunks = []; res.on('data', (c) => chunks.push(c)); res.on('end', () => done(null, Buffer.concat(chunks))); };

describe('sample content', () => {
  it('fills the public website with clearly marked material', async () => {
    const home = (await api().get(v1('/home')).expect(200)).body.data;
    expect(home.find((s) => s.type === 'hero').image.url).toBeTruthy();
    expect(home.find((s) => s.type === 'campaigns').data).toHaveLength(3);
    expect(home.find((s) => s.type === 'stats').data.isSample).toBe(true);
    for (const type of ['events', 'news', 'stories', 'gallery']) expect(home.find((s) => s.type === type).data.length, type).toBeGreaterThan(0);
    const org = (await api().get(v1('/organization'))).body.data;
    expect(org.isSample).toBe(true);
    expect(org.registrations).toEqual([]);
    const payment = (await api().get(v1('/donations/payment-details'))).body.data;
    expect(payment.isSample).toBe(true);
    expect(payment.upi.id).toBe('demo-only@sampleonly');
    for (const path of ['/team', '/library', '/categories', '/packages', '/gallery', '/gallery/media', '/campaigns', '/events', '/events?when=past', '/news']) {
      expect((await api().get(v1(path)).expect(200)).body.data.length, path).toBeGreaterThan(0);
    }
  });

  it('gives every verified sample donation one receipt that was never emailed', async () => {
    const verified = await Donation.find({ status: 'Verified' });
    const receipts = await Receipt.find();
    expect(receipts).toHaveLength(verified.length);
    expect(new Set(receipts.map((r) => String(r.donation))).size).toBe(verified.length);
    expect(receipts.every((r) => r.snapshot.isSample && r.emailStatus === 'not-sent' && r.receiptNumber.startsWith('SAMPLE-'))).toBe(true);
  });

  it('is not added twice or over real content', async () => {
    expect(await sampleBlocker()).toMatch(/already present/);
  });
});

describe('dashboard', () => {
  it('reports cards and charts from the database', async () => {
    const res = await admin.get('/admin/overview?range=year').expect(200);
    const { cards, charts, containsSampleData } = res.body.data;
    const verified = await Donation.aggregate([{ $match: { status: 'Verified', submittedAt: { $gte: new Date(res.body.data.range.from) } } }, { $group: { _id: null, total: { $sum: '$amount' }, n: { $sum: 1 } } }]);
    expect(cards.donations.verified).toEqual({ count: verified[0].n, amount: verified[0].total });
    expect(cards.donations.awaitingAllTime).toBe(await Donation.countDocuments({ status: 'Pending Verification' }));
    expect(cards.volunteers).toMatchObject({ total: 6, pendingApplications: 2 });
    for (const key of ['donations', 'campaigns', 'volunteers', 'events']) expect(Array.isArray(charts[key])).toBe(true);
    expect(containsSampleData).toBe(true);
    await admin.get('/admin/overview?range=custom').expect(400);
    await admin.get('/admin/overview?range=custom&from=2026-01-01&to=2026-12-31').expect(200);
  });

  it('shows each role only its own figures, alerts and search results', async () => {
    const view = (await projects.get('/admin/overview').expect(200)).body.data;
    expect(view.cards.volunteers).toBeUndefined();
    expect(view.cards.inquiries).toBeUndefined();
    const alerts = (await projects.get('/admin/notifications').expect(200)).body.data;
    expect(alerts.some((a) => a.url.startsWith('/admin/donations'))).toBe(false);
    const mine = (await admin.get('/admin/search?q=sample').expect(200)).body.data;
    expect(mine.some((r) => r.type === 'Donation')).toBe(true);
    const theirs = (await projects.get('/admin/search?q=sample').expect(200)).body.data;
    expect(theirs.some((r) => ['Donation', 'Volunteer', 'Inquiry', 'Account'].includes(r.type))).toBe(false);
  });
});

describe('reports', () => {
  const TYPES = ['donations', 'donations-verified', 'donations-pending', 'donations-rejected', 'summary-monthly', 'summary-yearly', 'campaigns', 'volunteers', 'applications', 'participation', 'attendance', 'events', 'registrations', 'inquiries', 'subscribers'];

  it.each(TYPES)('%s previews and exports as CSV, Excel and PDF', async (type) => {
    const preview = await admin.get(`/reports/${type}`).expect(200);
    expect(preview.body.data.columns.length).toBeGreaterThan(1);
    const csv = await admin.get(`/reports/${type}/export?format=csv`).expect(200);
    expect(csv.headers['content-type']).toMatch(/text\/csv/);
    expect(csv.text).toContain(`"${preview.body.data.columns[0].label}"`);
    const xlsx = await admin.get(`/reports/${type}/export?format=xlsx`).buffer(true).parse(binary).expect(200);
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(xlsx.body);
    expect(book.worksheets[0].rowCount).toBe(preview.body.data.meta.total + 1);
    const pdfFile = await admin.get(`/reports/${type}/export?format=pdf`).buffer(true).parse(binary).expect(200);
    expect(pdfFile.body.subarray(0, 5).toString()).toBe('%PDF-');
  });

  it('applies filters, records exports and limits donor identity', async () => {
    const pending = await admin.get('/reports/donations?status=Verified&limit=100').expect(200);
    expect(pending.body.data.rows.every((r) => r.status === 'Verified')).toBe(true);
    const restricted = await projects.get('/reports/donations?limit=100').expect(200);
    expect(restricted.body.data.rows.every((r) => r.email === '' && r.phone === '' && r.utr === '')).toBe(true);
    await projects.get('/reports/inquiries').expect(403);
    await admin.get('/reports/unknown').expect(404);
    await admin.get('/reports/__proto__').expect(404);
    await admin.get('/reports/donations/export?format=exe').expect(400);
    expect(await Report.countDocuments()).toBeGreaterThan(40);
  });

  it('neutralises spreadsheet formulas', () => {
    for (const value of ['=HYPERLINK("x")', '+1', '-2', '@cmd', '\tx']) expect(safeCell(value)).toBe(`'${value}`);
    expect(safeCell('Plain text')).toBe('Plain text');
    expect(safeCell(-5)).toBe(-5);
  });
});

describe('backups', () => {
  it('writes an encrypted archive, tests a restore and downloads it', async () => {
    const made = await admin.post('/backups').expect(201);
    const record = made.body.data;
    expect(record.status).toBe('completed');
    expect(record.counts.donations).toBe(await Donation.countDocuments());
    const file = await readFile(backupPath(record.fileName));
    expect(file.toString('latin1')).not.toContain('sample.invalid');
    expect(() => openArchive(file, 'a-different-key-0123456789-0123456789')).toThrow(/key is different/);
    const archive = openArchive(file);
    expect(archive.collections).not.toHaveProperty('sessions');
    expect(archive.collections).not.toHaveProperty('authtokens');

    const tested = await admin.post(`/backups/${record._id}/restore-test`).expect(200);
    expect(tested.body.data.passed, tested.body.data.detail).toBe(true);
    const names = (await mongoose.connection.getClient().db().admin().listDatabases()).databases.map((d) => d.name);
    expect(names).not.toContain(`restore_test_${record._id}`);

    const download = await admin.get(`/backups/${record._id}/download`).buffer(true).parse(binary).expect(200);
    expect(download.body.equals(file)).toBe(true);
    await projects.get(`/backups/${record._id}/download`).expect(403);
    await admin.delete(`/backups/${record._id}`).expect(200);
    expect(await Backup.countDocuments({ _id: record._id })).toBe(0);
  });

  it('runs the scheduled backup once a day', async () => {
    const evening = new Date();
    evening.setUTCHours(23, 0, 0, 0);
    expect(await backupIfDue(evening)).toBe(true);
    expect(await backupIfDue(evening)).toBe(false);
  });
});

describe('audit log', () => {
  it('lists and filters actions', async () => {
    const res = await admin.get('/audit-logs?action=export&resource=report').expect(200);
    expect(res.body.meta.total).toBeGreaterThan(0);
    expect(res.body.meta.actions).toContain('export');
    expect(await AuditLog.countDocuments()).toBeGreaterThan(0);
  });
  it('cannot be edited or deleted', async () => {
    const row = await AuditLog.findOne();
    await admin.delete(`/audit-logs/${row._id}`).expect(404);
    await admin.patch(`/audit-logs/${row._id}`).send({}).expect(404);
  });
});

describe('removing sample content', () => {
  it('clears demonstration records but keeps real ones and required pages', async () => {
    const category = (await Campaign.findOne()).category;
    const real = await createCampaign({ title: 'Real campaign', slug: 'real-campaign', category });
    const kept = await removeSample();
    expect(await Campaign.countDocuments()).toBe(1);
    expect((await Campaign.findOne())._id).toEqual(real._id);
    // The default categories belong to the organisation, so they stay (with their sample pictures removed).
    expect(await CampaignCategory.exists({ _id: category })).toBeTruthy();
    expect(await CampaignCategory.countDocuments()).toBeGreaterThanOrEqual(20);
    expect(await Donation.countDocuments()).toBe(0);
    expect(await Receipt.countDocuments()).toBe(0);
    expect(await Volunteer.countDocuments()).toBe(0);
    expect(await Event.countDocuments()).toBe(0);
    expect(await User.countDocuments({ email: /sample\.invalid$/ })).toBe(0);
    expect(await Media.countDocuments({ isSample: true })).toBe(kept.filter((k) => k.startsWith('File')).length);
    expect((await OrganizationInfo.findOne()).isSample).toBeFalsy();
    expect(await Page.countDocuments()).toBe(8);
    expect(await HomeSection.countDocuments()).toBeGreaterThanOrEqual(13);
    const home = await api().get(v1('/home')).expect(200);
    expect(home.body.data.find((s) => s.type === 'hero').image).toBeNull();
    expect(await sampleBlocker()).toBeTruthy();
  });
});
