import { Router } from 'express';
import { z } from 'zod';
import { News, Gallery, LibraryDocument, TeamMember, Page, Media, Inquiry, Subscriber, User } from '../models/index.js';
import { manageRouter } from '../controllers/crud.js';
import { storage } from '../services/storage.js';
import { removeIfUnused } from '../services/media.js';
import { getSetting } from '../services/settings.js';
import { sendEmail, notifyStaff, siteUrl } from '../services/email.js';
import { audit } from '../services/audit.js';
import { staff, identify } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { limiter } from '../middleware/security.js';
import { NEWS_STATUS, INQUIRY_STATUS, PROJECT_REPORT_CATEGORY } from '../config/constants.js';
import { hasPermission } from '../config/permissions.js';
import { allOf, paginate, parsePaging, parseSort, searchFilter, pickFilters, dateRange } from '../utils/query.js';
import { ok, created, paged } from '../utils/respond.js';
import { badRequest, conflict, forbidden, notFound } from '../utils/ApiError.js';
import { checkLink, signLink } from '../utils/crypto.js';
import { bool, email, idList, idParam, int, link, objectId, optionalId, optionalDate, optionalText, optionalPhone, text } from '../validators/common.js';

async function assertCategory(key, value) {
  if (value === undefined) return;
  const list = (await getSetting('taxonomies'))[key];
  if (!list.includes(value)) throw badRequest('Choose a category from the list', [{ field: 'category', message: 'Choose from the list' }]);
}

/* ---------- news ---------- */
const live = () => ({ status: 'Published', publishedAt: { $lte: new Date() } });
const NEWS_CARD = 'title slug excerpt category tags author publishedAt featuredImage featured isSample';
export const newsRoutes = Router();
newsRoutes.get('/', async (req, res) => {
  const filter = allOf(live(), pickFilters(req.query, { category: 'string' }), searchFilter(req.query.search, ['title', 'excerpt', 'tags']), typeof req.query.tag === 'string' ? { tags: req.query.tag } : {});
  return paged(res, await paginate(News, filter, parsePaging(req.query, { defaultLimit: 9 }), { sort: '-publishedAt', select: NEWS_CARD, populate: 'featuredImage' }));
});
newsRoutes.use('/manage', manageRouter({
  model: News, name: 'news', view: ['news.manage'], manage: ['news.manage'], searchFields: ['title', 'excerpt', 'author'],
  filters: { status: 'string', category: 'string', featured: 'bool' }, sortable: ['title', 'publishedAt', 'createdAt'], slugFrom: 'title',
  populate: ['featuredImage', { path: 'campaign', select: 'title' }], media: { image: ['featuredImage'] },
  schema: z.strictObject({
    title: text(200, 3), slug: optionalText(100), excerpt: text(500, 10), content: text(60000, 20), featuredImage: optionalId, author: text(120),
    category: text(80), tags: z.array(text(40)).max(15).optional(), campaign: optionalId, featured: bool.optional(), seoTitle: optionalText(180), seoDescription: optionalText(320),
    status: z.enum(NEWS_STATUS).optional(), publishedAt: optionalDate,
  }),
  prepare: async (data, { existing }) => {
    await assertCategory('newsCategories', data.category);
    const status = data.status ?? existing?.status;
    // A published article always has a date: clearing the field keeps the earlier one.
    if (status === 'Published' && !data.publishedAt && (data.publishedAt === null || !existing?.publishedAt)) return { ...data, publishedAt: existing?.publishedAt ?? new Date() };
    return data;
  },
}));
newsRoutes.get('/:slug', async (req, res) => {
  const article = await News.findOne({ slug: req.params.slug, ...live() }).select('-createdBy -updatedBy').populate(['featuredImage', { path: 'campaign', select: 'title slug' }]);
  if (!article) throw notFound('Article');
  let related = await News.find({ ...live(), category: article.category, _id: { $ne: article._id } }).sort('-publishedAt').limit(3).select(NEWS_CARD).populate('featuredImage');
  if (!related.length) related = await News.find({ ...live(), _id: { $ne: article._id } }).sort('-publishedAt').limit(3).select(NEWS_CARD).populate('featuredImage');
  return ok(res, { article, related });
});

/* ---------- gallery ---------- */
const visible = (items) => items.filter((m) => m && m.visibility === 'public');
export const galleryRoutes = Router();
galleryRoutes.get('/', async (req, res) => {
  const filter = allOf(
    { published: true }, pickFilters(req.query, { category: 'string', campaign: 'id', event: 'id' }), searchFilter(req.query.search, ['title', 'description']),
    req.query.scope === 'campaign' ? { campaign: { $ne: null } } : req.query.scope === 'event' ? { event: { $ne: null } } : {},
  );
  const result = await paginate(Gallery, filter, parsePaging(req.query, { defaultLimit: 12, maxLimit: 48 }), { sort: 'displayOrder -createdAt', populate: ['mediaItems', 'coverImage', { path: 'campaign', select: 'title slug' }, { path: 'event', select: 'title slug' }] });
  return paged(res, {
    ...result,
    items: result.items.map((g) => {
      const items = visible(g.mediaItems);
      return { ...g.toJSON(), mediaItems: undefined, coverImage: g.coverImage ?? items.find((m) => m.resourceType === 'image'), imageCount: items.filter((m) => m.resourceType === 'image').length, videoCount: items.filter((m) => m.resourceType === 'video').length };
    }),
  });
});
/** Flat stream of published photos or videos across albums. */
galleryRoutes.get('/media', async (req, res) => {
  const paging = parsePaging(req.query, { defaultLimit: 24, maxLimit: 60 });
  const filter = allOf({ published: true }, pickFilters(req.query, { category: 'string' }));
  const albums = await Gallery.find(filter).sort('displayOrder -createdAt').populate('mediaItems').limit(200);
  const seen = new Set();
  const all = albums.flatMap((a) => visible(a.mediaItems).map((m) => ({ ...m.toJSON(), album: { title: a.title, slug: a.slug } })))
    .filter((m) => (!['image', 'video'].includes(req.query.type) || m.resourceType === req.query.type) && !seen.has(String(m._id)) && seen.add(String(m._id)));
  return paged(res, { items: all.slice(paging.skip, paging.skip + paging.limit), meta: { page: paging.page, limit: paging.limit, total: all.length, pages: Math.max(1, Math.ceil(all.length / paging.limit)) } });
});
galleryRoutes.use('/manage', manageRouter({
  model: Gallery, name: 'gallery', view: ['gallery.manage'], manage: ['gallery.manage'], searchFields: ['title'], filters: { published: 'bool', category: 'string', campaign: 'id', event: 'id' },
  defaultSort: 'displayOrder -createdAt', sortable: ['title', 'createdAt', 'displayOrder'], slugFrom: 'title', orderable: true, newestFirst: true,
  populate: ['mediaItems', 'coverImage', { path: 'campaign', select: 'title' }, { path: 'event', select: 'title' }], listPopulate: ['coverImage', 'mediaItems'],
  media: { 'image|video': ['mediaItems'], image: ['coverImage'] },
  schema: z.strictObject({ title: text(180, 2), slug: optionalText(100), description: optionalText(1000), category: optionalText(80), campaign: optionalId, event: optionalId, mediaItems: idList(300).optional(), coverImage: optionalId, published: bool.optional(), displayOrder: int().optional() }),
  check: (_req, data, existing) => {
    if ((data.published ?? existing?.published) && !(data.mediaItems ?? existing?.mediaItems ?? []).length) throw badRequest('Add at least one photo or video before publishing', [{ field: 'mediaItems', message: 'Required to publish' }]);
  },
}));
galleryRoutes.get('/:slug', async (req, res) => {
  const album = await Gallery.findOne({ slug: req.params.slug, published: true }).populate(['mediaItems', 'coverImage', { path: 'campaign', select: 'title slug' }, { path: 'event', select: 'title slug' }]);
  if (!album) throw notFound('Album');
  return ok(res, { ...album.toJSON(), mediaItems: visible(album.mediaItems).map((m) => m.toJSON()) });
});

/* ---------- digital library ---------- */
const libraryPublic = { published: true, visibility: 'public', archived: false };
const libraryView = (d) => ({
  _id: d._id, title: d.title, slug: d.slug, description: d.description, category: d.category, publicationDate: d.publicationDate, fileType: d.fileType, fileSize: d.fileSize,
  downloadEnabled: d.downloadEnabled, isSample: d.isSample, previewable: d.fileType === 'application/pdf' || d.fileType?.startsWith('image/'), fileUrl: `/api/v1/library/${d._id}/file`,
});
export const libraryRoutes = Router();
libraryRoutes.get('/', async (req, res) => {
  const filter = allOf(libraryPublic, pickFilters(req.query, { category: 'string' }), searchFilter(req.query.search, ['title', 'description']), dateRange(req.query, 'publicationDate'));
  const result = await paginate(LibraryDocument, filter, parsePaging(req.query, { defaultLimit: 10 }), { sort: parseSort(req.query.sort, ['publicationDate', 'title'], '-publicationDate') });
  return paged(res, { ...result, items: result.items.map(libraryView) });
});
const projectOnly = (req) => !hasPermission(req.user, 'library.manage');
libraryRoutes.use('/manage', manageRouter({
  model: LibraryDocument, name: 'library-document', view: ['library.manage', 'library.projects'], manage: ['library.manage', 'library.projects'],
  searchFields: ['title', 'description'], filters: { category: 'string', visibility: 'string', published: 'bool', archived: 'bool' }, sortable: ['title', 'publicationDate', 'createdAt'],
  slugFrom: 'title', populate: ['file', { path: 'campaign', select: 'title' }],
  scope: (req) => (projectOnly(req) ? { category: PROJECT_REPORT_CATEGORY } : {}),
  schema: z.strictObject({ title: text(200, 3), slug: optionalText(100), description: optionalText(2000), category: text(80), campaign: optionalId, file: objectId, publicationDate: optionalDate, visibility: z.enum(['public', 'private']).optional(), published: bool.optional(), downloadEnabled: bool.optional(), archived: bool.optional() }),
  prepare: async (data, { req, existing }) => {
    await assertCategory('libraryCategories', data.category);
    if (projectOnly(req) && data.category !== undefined && data.category !== PROJECT_REPORT_CATEGORY) throw forbidden(`You can only manage ${PROJECT_REPORT_CATEGORY}`);
    if (!data.file || String(data.file) === String(existing?.file)) return data;
    // Library files live in private storage and are released only through the permission-checked route.
    const file = await Media.findOne({ _id: data.file, purpose: 'private-document' });
    if (!file) throw badRequest('Upload the document using the library uploader', [{ field: 'file', message: 'Upload a file' }]);
    if (projectOnly(req) && String(file.uploadedBy) !== String(req.user._id)) throw forbidden('Upload the file yourself');
    return { ...data, fileType: file.mimeType, fileSize: file.fileSize };
  },
  after: async (doc, { action, previous }) => {
    if (action === 'delete') await removeIfUnused(doc.file);
    else if (action === 'update' && String(previous.file) !== String(doc.file)) await removeIfUnused(previous.file);
  },
}));
libraryRoutes.get('/:id/file', limiter({ limit: 120 }), identify, validate({ params: idParam }), async (req, res) => {
  const doc = await LibraryDocument.findById(req.params.id).populate('file');
  const manager = req.staffCleared && (hasPermission(req.user, 'library.manage') || (hasPermission(req.user, 'library.projects') && doc?.category === PROJECT_REPORT_CATEGORY));
  const open = doc && doc.published && doc.visibility === 'public' && !doc.archived;
  if (!doc?.file || (!open && !manager)) throw notFound('Document');
  const download = req.query.download === '1';
  if (download && !doc.downloadEnabled && !manager) throw forbidden('Download is turned off for this document');
  const buffer = await storage.read(doc.file);
  if (download && !manager) await LibraryDocument.updateOne({ _id: doc._id }, { $inc: { downloadCount: 1 } });
  const inline = !download && (doc.file.mimeType === 'application/pdf' || doc.file.mimeType.startsWith('image/'));
  res.set({
    'Content-Type': doc.file.mimeType,
    'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename="${doc.slug}.${doc.file.filename.split('.').pop()}"`,
    'Cache-Control': open ? 'public, max-age=300' : 'private, no-store',
    'Content-Security-Policy': "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'self'",
  });
  return res.send(buffer);
});

/* ---------- team ---------- */
export const teamRoutes = Router();
teamRoutes.get('/', async (_req, res) => ok(res, await TeamMember.find({ active: true }).sort('displayOrder name').select('-privateNotes -joinedOn').populate('photograph')));
teamRoutes.use('/manage', manageRouter({
  model: TeamMember, name: 'team-member', view: ['team.view'], manage: ['team.manage'], searchFields: ['name', 'designation', 'department'], filters: { active: 'bool', group: 'string' },
  defaultSort: 'displayOrder name', sortable: ['name', 'displayOrder', 'joinedOn'], orderable: true, populate: 'photograph', media: { image: ['photograph'] },
  schema: z.strictObject({
    name: text(120, 2), designation: text(120), group: z.enum(['Leadership', 'Team']).optional(), department: optionalText(100), photograph: optionalId, biography: optionalText(3000),
    socialLinks: z.strictObject({ linkedin: link.optional(), x: link.optional(), facebook: link.optional(), instagram: link.optional(), youtube: link.optional(), whatsapp: link.optional(), email: z.union([z.literal(''), email]).optional() }).optional(),
    displayOrder: int().optional(), active: bool.optional(), joinedOn: optionalDate, privateNotes: optionalText(3000),
  }),
}));

/* ---------- pages ---------- */
export const LEGAL_PAGES = ['privacy-policy', 'terms', 'donation-policy', 'refund-policy', 'volunteer-guidelines', 'disclaimer', 'faq'];
/** Pages the website always needs: they cannot be deleted or change address. */
const REQUIRED_PAGES = [...LEGAL_PAGES, 'volunteer-information'];
export const pageRoutes = Router();
pageRoutes.use('/manage', manageRouter({
  model: Page, name: 'page', view: ['content.manage'], manage: ['content.manage'], searchFields: ['title', 'slug'], defaultSort: 'title', slugFrom: 'title',
  schema: z.strictObject({ title: text(180, 2), slug: optionalText(90), summary: optionalText(400), content: optionalText(60000), items: z.array(z.strictObject({ question: text(300), answer: text(3000), group: optionalText(80) })).max(100).optional(), published: bool.optional(), needsReview: bool.optional(), seoTitle: optionalText(180), seoDescription: optionalText(320) }),
  prepare: (data, { existing }) => { if (existing && REQUIRED_PAGES.includes(existing.slug)) delete data.slug; return data; },
  beforeDelete: (page) => { if (REQUIRED_PAGES.includes(page.slug)) throw conflict('This page is required by the website. Unpublish it instead.'); },
}));
pageRoutes.get('/:slug', async (req, res) => {
  const page = await Page.findOne({ slug: req.params.slug, published: true }).select('-updatedBy');
  if (!page) throw notFound('Page');
  return ok(res, page);
});

/* ---------- inquiries ---------- */
export const inquiryRoutes = Router();
inquiryRoutes.post('/', limiter({ windowMinutes: 60, limit: 10 }), validate({
  body: z.strictObject({ name: text(120, 2), email, phone: optionalPhone, subject: text(200, 3), message: text(5000, 10), website: z.string().max(0, 'Submission rejected').optional(), consent: z.literal(true, { error: 'Please accept the privacy notice' }) }),
}), async (req, res) => {
  const { consent: _c, website: _w, ...data } = req.body;
  if ((data.message.match(/https?:\/\//gi) ?? []).length > 3) throw badRequest('Please remove some of the links from your message');
  if (await Inquiry.exists({ email: data.email, message: data.message, createdAt: { $gt: new Date(Date.now() - 600000) } })) throw conflict('We already received this message');
  const inquiry = await Inquiry.create(data);
  await Promise.all([
    sendEmail('inquiry-received', inquiry.email, { name: inquiry.name, subject: inquiry.subject }),
    notifyStaff('inquiries', 'inquiries.manage', 'inquiry-admin', { name: inquiry.name, subject: inquiry.subject, url: siteUrl('/admin/inquiries') }),
  ]);
  return created(res, {}, 'Thank you. Your message has been received.');
});
export const inquiryFilter = (q) => allOf(pickFilters(q, { status: 'string', assignedTo: 'id' }), searchFilter(q.search, ['name', 'email', 'phone', 'subject', 'message']), dateRange(q));
const inbox = Router();
inquiryRoutes.use('/manage', inbox);
inbox.get('/', ...staff('inquiries.view'), async (req, res) =>
  paged(res, await paginate(Inquiry, inquiryFilter(req.query), parsePaging(req.query), { sort: parseSort(req.query.sort, ['createdAt', 'name', 'status']), populate: { path: 'assignedTo', select: 'name' } })));
inbox.get('/:id', ...staff('inquiries.view'), validate({ params: idParam }), async (req, res) => {
  const row = await Inquiry.findById(req.params.id).populate([{ path: 'assignedTo', select: 'name' }, { path: 'adminNotes.by', select: 'name' }]);
  if (!row) throw notFound('Inquiry');
  return ok(res, row);
});
inbox.patch('/:id', ...staff('inquiries.manage'), validate({ params: idParam, body: z.strictObject({ status: z.enum(INQUIRY_STATUS).optional(), assignedTo: optionalId, note: optionalText(2000), responseSummary: optionalText(3000) }) }), async (req, res) => {
  const row = await Inquiry.findById(req.params.id);
  if (!row) throw notFound('Inquiry');
  const { note, ...changes } = req.body;
  if (changes.assignedTo && !(await User.exists({ _id: changes.assignedTo, userType: 'staff', status: 'active' }))) throw badRequest('Choose an active administrator');
  const before = { status: row.status, assignedTo: row.assignedTo };
  row.set(changes);
  if (note) row.adminNotes.push({ note, by: req.user._id });
  if (changes.status === 'Responded' && !row.respondedAt) row.respondedAt = new Date();
  await row.save();
  await audit(req, 'update', 'inquiry', row._id, { before, after: changes });
  return ok(res, row, 'Inquiry updated');
});

/* ---------- newsletter ---------- */
export const subscriberRoutes = Router();
export const unsubscribeUrl = (s) => siteUrl(`/unsubscribe?id=${s._id}&token=${signLink('unsubscribe', String(s._id), 365 * 86400)}`);
subscriberRoutes.post('/', limiter({ windowMinutes: 60, limit: 10 }), validate({ body: z.strictObject({ email, name: optionalText(120), consent: z.literal(true, { error: 'Please tick the consent box' }), website: z.string().max(0).optional() }) }), async (req, res) => {
  const existing = await Subscriber.findOne({ email: req.body.email });
  if (existing?.status !== 'subscribed') {
    const row = await Subscriber.findOneAndUpdate({ email: req.body.email }, { name: req.body.name, status: 'subscribed', consentAt: new Date(), $unset: { unsubscribedAt: 1 } }, { upsert: true, returnDocument: 'after' });
    await sendEmail('subscribed', row.email, { url: unsubscribeUrl(row) });
  }
  // The same answer either way, so the list cannot be probed.
  return ok(res, {}, 'Thank you for subscribing');
});
subscriberRoutes.post('/unsubscribe', limiter({ limit: 20 }), validate({ body: z.strictObject({ id: objectId, token: text(200) }) }), async (req, res) => {
  if (!checkLink('unsubscribe', req.body.id, req.body.token)) throw forbidden('This unsubscribe link is invalid');
  await Subscriber.updateOne({ _id: req.body.id }, { status: 'unsubscribed', unsubscribedAt: new Date() });
  return ok(res, {}, 'You have been unsubscribed');
});
export const subscriberFilter = (q) => allOf(pickFilters(q, { status: 'string' }), searchFilter(q.search, ['email', 'name']), dateRange(q));
subscriberRoutes.use('/manage', manageRouter({
  model: Subscriber, name: 'subscriber', view: ['subscribers.manage'], manage: ['subscribers.manage'], searchFields: ['email', 'name'], filters: { status: 'string' }, sortable: ['createdAt', 'email'],
  canCreate: false, schema: z.strictObject({ status: z.enum(['subscribed', 'unsubscribed']), name: optionalText(120) }),
}));
