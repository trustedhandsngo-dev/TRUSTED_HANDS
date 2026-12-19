import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CampaignCategory, EmailLog, HomeSection, Inquiry, Media, Page, Subscriber } from '../src/models/index.js';
import { api, createAccount, createCampaign, jpg, pdf, png, publicImage, signIn, staffSession, startDatabase, stopDatabase, submitDonation, configurePayments, unique, v1 } from './helpers.js';

let admin;
let projects;
let hr;
let cover;
beforeAll(async () => {
  await startDatabase();
  admin = await staffSession('super-admin');
  projects = await staffSession('project-manager');
  hr = await staffSession('hr');
  cover = String((await publicImage())._id);
});
afterAll(stopDatabase);

const uploadDocument = async (session, purpose = 'private-document') => (await session.post('/media').field('purpose', purpose).attach('files', pdf(), 'report.pdf').expect(201)).body.data[0];

describe('campaigns and categories', () => {
  const body = (category, extra = {}) => ({ title: `Water ${unique()}`, category, shortDescription: 'Clean water for the school.', targetAmount: 5000, ...extra });

  it('keeps drafts private and requires a cover image to publish', async () => {
    const category = (await projects.post('/categories/manage').send({ name: 'Water' }).expect(201)).body.data;
    const draft = (await projects.post('/campaigns/manage').send(body(category._id)).expect(201)).body.data;
    expect(draft.status).toBe('Draft');
    await api().get(v1(`/campaigns/${draft.slug}`)).expect(404);
    await projects.patch(`/campaigns/manage/${draft._id}`).send({ status: 'Published' }).expect(400);
    await projects.patch(`/campaigns/manage/${draft._id}`).send({ status: 'Published', coverImage: cover }).expect(200);
    await api().get(v1(`/campaigns/${draft.slug}`)).expect(200);
    await projects.patch(`/campaigns/manage/${draft._id}`).send({ status: 'Archived' }).expect(200);
    await api().get(v1(`/campaigns/${draft.slug}`)).expect(404);
  });

  it('refuses client-supplied totals', async () => {
    const campaign = await createCampaign();
    await projects.patch(`/campaigns/manage/${campaign._id}`).send({ raisedAmount: 999999 }).expect(400);
  });

  it('searches, filters by category and sorts, treating search text literally', async () => {
    await createCampaign({ title: 'Zebra crossing (safety)', slug: `zebra-${unique()}`, targetAmount: 900000 });
    const found = await api().get(v1('/campaigns')).query({ search: 'crossing (safety' }).expect(200);
    expect(found.body.meta.total).toBe(1);
    const sorted = await api().get(v1('/campaigns?sort=target&limit=2')).expect(200);
    expect(sorted.body.data[0].targetAmount).toBe(900000);
    expect((await api().get(v1('/campaigns?category=missing'))).body.meta.total).toBe(0);
  });

  it('requires reassignment before deleting a used category and protects campaigns with donations', async () => {
    await configurePayments();
    const a = (await projects.post('/categories/manage').send({ name: 'Old' }).expect(201)).body.data;
    const b = (await projects.post('/categories/manage').send({ name: 'New' }).expect(201)).body.data;
    const campaign = await createCampaign({ category: a._id });
    await projects.delete(`/categories/manage/${a._id}`).expect(409);
    await projects.delete(`/categories/manage/${a._id}?reassignTo=${b._id}`).expect(200);
    expect((await api().get(v1(`/campaigns/${campaign.slug}`))).body.data.campaign.category.name).toBe('New');
    expect((await submitDonation({ campaign: String(campaign._id) })).status).toBe(201);
    await admin.delete(`/campaigns/manage/${campaign._id}`).expect(409);
  });
});

describe('news', () => {
  const article = (extra = {}) => ({ title: `Story ${unique()}`, excerpt: 'A short excerpt for the story.', content: 'The full content of the story goes here.', author: 'Editor', category: 'Announcements', ...extra });

  it('publishes only what is published and due', async () => {
    const draft = (await projects.post('/news/manage').send(article()).expect(201)).body.data;
    const later = (await projects.post('/news/manage').send(article({ status: 'Published', publishedAt: new Date(Date.now() + 86400000).toISOString() })).expect(201)).body.data;
    const now = (await projects.post('/news/manage').send(article({ status: 'Published' })).expect(201)).body.data;
    await api().get(v1(`/news/${draft.slug}`)).expect(404);
    await api().get(v1(`/news/${later.slug}`)).expect(404);
    await api().get(v1(`/news/${now.slug}`)).expect(200);
    const list = await api().get(v1('/news')).expect(200);
    expect(list.body.data.map((n) => n.slug)).toEqual([now.slug]);
  });

  it('generates distinct slugs and checks the category list', async () => {
    const first = (await projects.post('/news/manage').send(article({ title: 'Same title' })).expect(201)).body.data;
    const second = (await projects.post('/news/manage').send(article({ title: 'Same title' })).expect(201)).body.data;
    expect(second.slug).not.toBe(first.slug);
    await projects.post('/news/manage').send(article({ category: 'Not a category' })).expect(400);
    await hr.post('/news/manage').send(article()).expect(403);
  });
});

describe('gallery and media', () => {
  it('uploads several files, resizes images and reports usage before deletion', async () => {
    const res = await projects.post('/media').field('purpose', 'content').field('altText', 'Field work').attach('files', await png(800, 600), 'one.png').attach('files', await jpg(), 'two.jpg').expect(201);
    const [one, two] = res.body.data;
    const small = await api().get(v1(`/media/${one._id}/content?w=320`)).expect(200);
    expect(small.headers['content-type']).toBe('image/webp');
    await projects.post('/gallery/manage').send({ title: 'Empty', published: true }).expect(400);
    const album = (await projects.post('/gallery/manage').send({ title: 'Field', mediaItems: [one._id, two._id], published: true }).expect(201)).body.data;
    const view = await api().get(v1(`/gallery/${album.slug}`)).expect(200);
    expect(view.body.data.mediaItems).toHaveLength(2);
    const usage = await projects.get(`/media/${one._id}/usage`).expect(200);
    expect(usage.body.data[0].label).toBe('Gallery');
    await projects.delete(`/media/${one._id}`).expect(409);
    await projects.delete(`/gallery/manage/${album._id}`).expect(200);
    await projects.delete(`/media/${one._id}`).expect(200);
  });

  it('rejects unsupported, disguised and oversized files', async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>');
    await projects.post('/media').field('purpose', 'content').attach('files', svg, 'x.svg').expect(400);
    await projects.post('/media').field('purpose', 'content').attach('files', Buffer.from('MZ executable'), 'x.jpg').expect(400);
    await projects.post('/media').field('purpose', 'content').attach('files', pdf(), 'x.jpg').expect(400);
    const big = Buffer.concat([await jpg(), Buffer.alloc(6 * 1024 * 1024)]);
    const res = await projects.post('/media').field('purpose', 'content').attach('files', big, 'big.jpg');
    expect([400, 413]).toContain(res.status);
    await projects.post('/media').field('purpose', 'donation-proof').attach('files', await png(), 'x.png').expect(400);
  });

  it('replaces a file in place without breaking references', async () => {
    const [file] = (await projects.post('/media').field('purpose', 'content').attach('files', await png(), 'a.png').expect(201)).body.data;
    const before = await Media.findById(file._id);
    await projects.post(`/media/${file._id}/replace`).attach('file', await png(100, 100), 'b.png').expect(200);
    const after = await Media.findById(file._id);
    expect(after.publicId).not.toBe(before.publicId);
    expect(after.width).toBe(100);
  });
});

describe('digital library', () => {
  const doc = (file, extra = {}) => ({ title: `Report ${unique()}`, category: 'Annual Reports', file, published: true, ...extra });

  it('serves public documents and keeps private ones restricted', async () => {
    const file = await uploadDocument(admin);
    await api().get(v1(`/media/${file._id}/content`)).expect(403);
    const open = (await admin.post('/library/manage').send(doc(file._id)).expect(201)).body.data;
    await api().get(v1(`/library/${open._id}/file`)).expect(200).expect('Content-Type', 'application/pdf');
    const secret = (await admin.post('/library/manage').send(doc((await uploadDocument(admin))._id, { visibility: 'private' })).expect(201)).body.data;
    await api().get(v1(`/library/${secret._id}/file`)).expect(404);
    await hr.get(`/library/${secret._id}/file`).expect(404);
    await admin.get(`/library/${secret._id}/file`).expect(200);
    expect((await api().get(v1('/library'))).body.data.map((d) => d._id)).toEqual([open._id]);
  });

  it('honours the download switch and archiving', async () => {
    const created = (await admin.post('/library/manage').send(doc((await uploadDocument(admin))._id, { downloadEnabled: false })).expect(201)).body.data;
    await api().get(v1(`/library/${created._id}/file?download=1`)).expect(403);
    await api().get(v1(`/library/${created._id}/file`)).expect(200);
    await admin.patch(`/library/manage/${created._id}`).send({ archived: true }).expect(200);
    await api().get(v1(`/library/${created._id}/file`)).expect(404);
  });

  it('limits a project manager to project reports', async () => {
    const file = await uploadDocument(projects);
    await projects.post('/library/manage').send(doc(file._id)).expect(403);
    await projects.post('/library/manage').send(doc(file._id, { category: 'Project Reports' })).expect(201);
    const list = await projects.get('/library/manage').expect(200);
    expect(list.body.data.every((d) => d.category === 'Project Reports')).toBe(true);
    const annual = (await admin.get('/library/manage?category=Annual%20Reports')).body.data[0];
    await projects.get(`/library/manage/${annual._id}`).expect(404);
    await projects.patch(`/library/manage/${annual._id}`).send({ title: 'Changed' }).expect(404);
  });

  it('rejects a public file as a library document', async () => {
    await admin.post('/library/manage').send(doc(cover)).expect(400);
  });
});

describe('private HR and administrative records', () => {
  it('are managed by HR, stay private and block deletion of attached files', async () => {
    const file = await uploadDocument(hr, 'record-document');
    await api().get(v1(`/media/${file._id}/content`)).expect(403);
    await projects.get(`/media/${file._id}/content`).expect(403);
    await hr.get(`/media/${file._id}/content`).expect(200);
    await projects.post('/media').field('purpose', 'record-document').attach('files', pdf(), 'x.pdf').expect(403);
    const staffRecord = await hr.post('/staff-records/manage').send({ fullName: 'Asha Menon', designation: 'Accountant', joinedOn: '2024-04-01', documents: [file._id] }).expect(201);
    await hr.post('/staff-records/manage').send({ fullName: 'Bad dates', joinedOn: '2024-04-01', endedOn: '2023-01-01' }).expect(400);
    await hr.post('/staff-records/manage').send({ fullName: 'Wrong file', documents: [cover] }).expect(400);
    await hr.post('/admin-records/manage').send({ title: 'Office agreement', recordType: 'Agreement', recordDate: '2025-01-01' }).expect(201);
    await hr.delete(`/media/${file._id}`).expect(409);
    await projects.get(`/staff-records/manage/${staffRecord.body.data._id}`).expect(403);
    const search = await hr.get('/staff-records/manage?search=menon').expect(200);
    expect(search.body.meta.total).toBe(1);
  });
});

describe('team, pages and organisation', () => {
  it('never publishes private team notes', async () => {
    await hr.post('/team/manage').send({ name: 'Visible Person', designation: 'Lead', privateNotes: 'salary discussion', socialLinks: { linkedin: 'https://example.org/in' } }).expect(201);
    await hr.post('/team/manage').send({ name: 'Bad Link', designation: 'Lead', socialLinks: { linkedin: 'javascript:alert(1)' } }).expect(400);
    const publicTeam = await api().get(v1('/team')).expect(200);
    expect(JSON.stringify(publicTeam.body)).not.toContain('salary');
  });

  it('ships required pages that can be edited but not deleted', async () => {
    for (const slug of ['privacy-policy', 'terms', 'donation-policy', 'refund-policy', 'volunteer-guidelines', 'disclaimer', 'faq']) {
      const res = await api().get(v1(`/pages/${slug}`)).expect(200);
      expect(res.body.data.needsReview).toBe(true);
    }
    const page = await Page.findOne({ slug: 'terms' });
    await admin.patch(`/pages/manage/${page._id}`).send({ slug: 'renamed', content: 'Updated terms.' }).expect(200);
    expect((await Page.findById(page._id)).slug).toBe('terms');
    await admin.delete(`/pages/manage/${page._id}`).expect(409);
  });

  it('ships an editable volunteer information page and the twenty default categories', async () => {
    const res = await api().get(v1('/pages/volunteer-information')).expect(200);
    expect(res.body.data.content).toContain('Why volunteer with us');
    expect(res.body.data.items.length).toBeGreaterThan(0);
    const page = await Page.findOne({ slug: 'volunteer-information' });
    await admin.delete(`/pages/manage/${page._id}`).expect(409);
    const names = (await CampaignCategory.find()).map((c) => c.name);
    for (const name of ['Blood Donation', 'Swachh Bharat', 'Rainwater Harvesting', 'Tribal Welfare', 'Women’s Empowerment']) expect(names).toContain(name);
  });

  it('validates map, social and finance fields, and shows only visible registrations', async () => {
    await admin.patch('/organization/manage').send({ mapEmbedUrl: 'https://evil.example/frame' }).expect(400);
    await admin.patch('/organization/manage').send({ social: { facebook: 'javascript:alert(1)' } }).expect(400);
    await admin.patch('/organization/manage').send({ donation: { bank: { accountHolder: 'x', ifsc: 'bad' } } }).expect(400);
    await admin.patch('/organization/manage').send({ colors: { primary: 'red;}', secondary: '#000000', accent: '#000000' } }).expect(400);
    await admin.patch('/organization/manage').send({ registrations: [{ label: 'Shown', number: 'A1', visible: true }, { label: 'ISO 9001', visible: true }, { label: 'Hidden', number: 'B2', visible: false }] }).expect(200);
    const res = await api().get(v1('/organization')).expect(200);
    // A certificate with only a name still shows once it is marked visible.
    expect(res.body.data.registrations.map((r) => r.label)).toEqual(['Shown', 'ISO 9001']);
  });
});

describe('homepage and settings', () => {
  it('returns sections in order, hides disabled ones and can be reordered', async () => {
    const first = await api().get(v1('/home')).expect(200);
    expect(first.body.data[0].type).toBe('hero');
    expect(first.body.data.length).toBeGreaterThanOrEqual(13);
    const ids = (await HomeSection.find().sort('displayOrder')).map((s) => String(s._id));
    await admin.put('/home/manage/order').send({ ids: [ids[1], ids[0], ...ids.slice(2)] }).expect(200);
    await admin.patch(`/home/manage/${ids[0]}`).send({ enabled: false }).expect(200);
    const next = await api().get(v1('/home')).expect(200);
    expect(next.body.data[0].type).toBe('intro');
    expect(next.body.data.some((s) => s.type === 'hero')).toBe(false);
    await admin.post('/home/manage').send({ type: 'custom', title: 'Bad', buttons: [{ label: 'x', url: 'javascript:alert(1)', style: 'primary' }] }).expect(400);
  });

  it('computes impact figures from records', async () => {
    await admin.put('/settings/manage/impact').send({ isSample: false, items: [{ label: 'Raised', source: 'donationTotal', value: 999999, visible: true }] }).expect(200);
    const home = await api().get(v1('/home')).expect(200);
    const stats = home.body.data.find((s) => s.type === 'stats').data;
    expect(stats.items[0].value).toBe(0);
  });

  it('saves categories and navigation', async () => {
    const taxonomies = (await admin.get('/settings/manage/taxonomies')).body.data;
    await admin.put('/settings/manage/taxonomies').send({ ...taxonomies, newsCategories: ['A', 'a'] }).expect(400);
    await admin.put('/settings/manage/taxonomies').send({ ...taxonomies, newsCategories: [...taxonomies.newsCategories, 'Field Notes'] }).expect(200);
    expect((await api().get(v1('/settings/public'))).body.data.taxonomies.newsCategories).toContain('Field Notes');
    await admin.get('/settings/manage/unknown').expect(404);
  });
});

describe('inquiries and subscribers', () => {
  const message = (extra = {}) => ({ name: 'Farah', email: 'farah@example.org', subject: 'Question', message: 'I would like to know more about your work.', consent: true, ...extra });

  it('stores an inquiry, emails both sides and manages its status', async () => {
    await api().post(v1('/inquiries')).send(message()).expect(201);
    await api().post(v1('/inquiries')).send(message()).expect(409);
    await api().post(v1('/inquiries')).send(message({ message: 'Another message entirely here', website: 'bot' })).expect(400);
    await api().post(v1('/inquiries')).send(message({ message: 'http://a.io http://b.io http://c.io http://d.io' })).expect(400);
    expect(await EmailLog.exists({ to: 'farah@example.org', template: 'inquiry-received' })).toBeTruthy();
    expect(await EmailLog.exists({ template: 'inquiry-admin' })).toBeTruthy();
    const row = await Inquiry.findOne();
    await hr.patch(`/inquiries/manage/${row._id}`).send({ status: 'Responded', assignedTo: String(hr.user._id), note: 'Called back' }).expect(200);
    expect((await Inquiry.findById(row._id)).respondedAt).toBeTruthy();
    const volunteer = await signIn(await createAccount());
    await hr.patch(`/inquiries/manage/${row._id}`).send({ assignedTo: String(volunteer.user._id) }).expect(400);
  });

  it('subscribes with consent and unsubscribes through a signed link', async () => {
    await api().post(v1('/subscribers')).send({ email: 'news@example.org' }).expect(400);
    await api().post(v1('/subscribers')).send({ email: 'news@example.org', consent: true }).expect(200);
    await api().post(v1('/subscribers')).send({ email: 'news@example.org', consent: true }).expect(200);
    expect(await Subscriber.countDocuments()).toBe(1);
    const mail = await EmailLog.findOne({ to: 'news@example.org' });
    const url = new URL(/href="([^"]*unsubscribe[^"]*)"/.exec(mail.html)[1].replace(/&amp;/g, '&'));
    await api().post(v1('/subscribers/unsubscribe')).send({ id: url.searchParams.get('id'), token: '1.bad' }).expect(403);
    await api().post(v1('/subscribers/unsubscribe')).send({ id: url.searchParams.get('id'), token: url.searchParams.get('token') }).expect(200);
    expect((await Subscriber.findOne()).status).toBe('unsubscribed');
  });
});
