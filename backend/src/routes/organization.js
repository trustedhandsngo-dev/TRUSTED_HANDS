// import { Router } from 'express';
// import { z } from 'zod';
// import { HomeSection, Campaign, Event, News, Gallery, Donation, Volunteer } from '../models/index.js';
// import { manageRouter } from '../controllers/crud.js';
// import { getOrganization, getSetting, saveSetting } from '../services/settings.js';
// import { publicCards } from '../services/campaigns.js';
// import { assertPublicMedia } from '../services/media.js';
// import { audit } from '../services/audit.js';
// import { staff } from '../middleware/auth.js';
// import { parse, validate } from '../middleware/validate.js';
// import { DONATION_STATUS, OCCASIONS, PUBLIC_CAMPAIGN_STATUS, SECTION_TYPES } from '../config/constants.js';
// import { hasPermission } from '../config/permissions.js';
// import { env } from '../config/env.js';
// import { ok } from '../utils/respond.js';
// import { badRequest, forbidden, notFound } from '../utils/ApiError.js';
// import { eventCard } from './events.js';
// import { bool, colour, email, httpUrl, idList, idParam, int, link, money, optionalId, optionalText, text } from '../validators/common.js';

// const MEDIA_PATHS = ['logo', 'footerLogo', 'favicon', 'founder.photo', 'awards.image', 'registrations.document', 'photos', 'donation.upiQr', 'receipt.signature'];

// /* ---------- organisation ---------- */
// const titled = (max = 30) => z.array(z.strictObject({ title: text(150), description: optionalText(600) })).max(max);
// const optionalEmail = z.union([z.literal(''), email]);
// export const organisationSchema = z.strictObject({
//   name: text(150, 2), websiteName: optionalText(150), tagline: optionalText(250), description: optionalText(600),
//   introduction: optionalText(5000), history: optionalText(8000), mission: optionalText(2000), vision: optionalText(2000),
//   values: titled(), objectives: z.array(text(600)).max(40), approach: optionalText(5000), areasOfWork: titled(40),
//   founder: z.strictObject({ name: optionalText(120), designation: optionalText(120), message: optionalText(5000), biography: optionalText(3000), photo: optionalId }),
//   structure: titled(40),
//   achievements: z.array(z.strictObject({ title: text(150), description: optionalText(600), year: optionalText(10) })).max(60),
//   awards: z.array(z.strictObject({ title: text(150), description: optionalText(600), year: optionalText(10), image: optionalId })).max(60),
//   registrations: z.array(z.strictObject({ label: text(120), number: optionalText(120), notes: optionalText(300), document: optionalId, visible: bool })).max(30),
//   photos: idList(30), address: optionalText(500), phone: optionalText(30), email: optionalEmail, emergencyContact: optionalText(60), officeHours: optionalText(200),
//   mapEmbedUrl: z.string().max(1000).refine((v) => v === '' || /^https:\/\/(www\.)?(google\.com\/maps\/embed|maps\.google\.com\/maps)/.test(v), 'Paste the embed address from Google Maps (Share > Embed a map)'),
//   mapLink: httpUrl,
//   social: z.strictObject({ facebook: httpUrl, instagram: httpUrl, x: httpUrl, youtube: httpUrl, linkedin: httpUrl, whatsapp: httpUrl }).partial(),
//   logo: optionalId, footerLogo: optionalId, favicon: optionalId,
//   colors: z.strictObject({ primary: colour, secondary: colour, accent: colour }),
//   footerText: optionalText(800), copyrightText: optionalText(250), isSample: bool,
//   donation: z.strictObject({
//     upiId: z.union([z.literal(''), z.string().trim().regex(/^[\w.-]{2,}@[a-zA-Z][\w.-]{1,}$/, 'A UPI ID looks like name@bank')]),
//     upiName: optionalText(150), upiQr: optionalId,
//     bank: z.strictObject({
//       accountHolder: optionalText(150), bankName: optionalText(150),
//       accountNumber: z.union([z.literal(''), z.string().trim().regex(/^[A-Za-z0-9]{6,34}$/, 'Digits or letters only')]),
//       ifsc: z.union([z.literal(''), z.string().trim().toUpperCase().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, 'IFSC looks like ABCD0123456')]),
//       branch: optionalText(150), accountType: optionalText(40),
//     }),
//     instructions: optionalText(3000), minimumAmount: money, suggestedAmounts: z.array(money).max(8),
//   }).partial(),
//   tax: z.strictObject({ enabled80G: bool, statement: optionalText(1500), approvalNumber: optionalText(120) }),
//   receipt: z.strictObject({ prefix: z.string().regex(/^[A-Za-z0-9]{1,12}$/, 'Up to 12 letters or digits'), signatoryName: optionalText(120), signatoryTitle: optionalText(120), signature: optionalId, footerNote: optionalText(600) }).partial(),
// }).partial();

// const FINANCE = ['donation', 'tax', 'receipt'];

// export const organizationRoutes = Router();
// organizationRoutes.get('/', async (_req, res) => {
//   const org = (await getOrganization(MEDIA_PATHS)).toJSON();
//   // Financial and receipt configuration is served only by the donation endpoints.
//   const { donation: _d, receipt: _r, tax, registrations, ...pub } = org;
//   return ok(res, {
//     ...pub,
//     registrations: (registrations ?? []).filter((r) => r.visible && (r.number || r.document)),
//     tax: tax?.enabled80G ? { enabled80G: true, statement: tax.statement } : { enabled80G: false },
//   });
// });
// organizationRoutes.get('/manage', ...staff('organization.manage', 'finance.settings'), async (req, res) => {
//   const org = (await getOrganization(MEDIA_PATHS)).toJSON();
//   if (!hasPermission(req.user, 'finance.settings')) for (const key of FINANCE) delete org[key];
//   return ok(res, org);
// });
// organizationRoutes.patch('/manage', ...staff('organization.manage', 'finance.settings'), async (req, res) => {
//   const data = parse(organisationSchema, req.body);
//   const keys = Object.keys(data);
//   if (!keys.length) throw badRequest('Nothing to update');
//   if (keys.some((k) => FINANCE.includes(k)) && !hasPermission(req.user, 'finance.settings')) throw forbidden('Only the Super Admin can change payment, receipt and tax settings');
//   if (keys.some((k) => !FINANCE.includes(k)) && !hasPermission(req.user, 'organization.manage')) throw forbidden();
//   await assertPublicMedia([data.logo, data.footerLogo, data.favicon, data.founder?.photo, ...(data.awards ?? []).map((a) => a.image), ...(data.photos ?? []), data.donation?.upiQr, data.receipt?.signature]);
//   await assertPublicMedia((data.registrations ?? []).map((r) => r.document), ['raw', 'image']);
//   const org = await getOrganization();
//   const before = org.toObject();
//   // Nested settings are merged so a partial form never erases sibling values.
//   for (const [key, value] of Object.entries(data)) {
//     if (['donation', 'receipt', 'social'].includes(key)) {
//       for (const [child, v] of Object.entries(value)) org.set(`${key}.${child}`, v);
//     } else org.set(key, value);
//   }
//   if (org.tax?.enabled80G && !(org.tax.statement && org.tax.approvalNumber)) throw badRequest('Enter the 80G statement and approval number before enabling it', [{ field: 'tax.statement', message: 'Required to show 80G wording' }]);
//   await org.save();
//   await audit(req, 'update', 'organization', org._id, { before: Object.fromEntries(keys.map((k) => [k, before[k]])), after: data });
//   return ok(res, await getOrganization(MEDIA_PATHS), 'Saved');
// });

// /* ---------- settings ---------- */
// const navList = z.array(z.strictObject({ label: text(60), url: link, visible: bool })).max(20);
// const categoryList = z.array(text(80)).min(1, 'Keep at least one entry').max(60).refine((v) => new Set(v.map((x) => x.toLowerCase())).size === v.length, 'Entries must be unique');
// export const SETTINGS = {
//   seo: { permission: 'settings.manage', schema: z.strictObject({ titleSuffix: optionalText(80), defaultDescription: optionalText(320), defaultImage: optionalId, indexingEnabled: bool }) },
//   security: { permission: 'security.manage', schema: z.strictObject({ requireStaff2FA: bool, maxFailedLogins: int(3, 20), lockMinutes: int(1, 1440) }) },
//   notifications: { permission: 'settings.manage', schema: z.strictObject({ adminEmails: z.array(email).max(10), donationAlerts: bool, applicationAlerts: bool, inquiryAlerts: bool }) },
//   taxonomies: { permission: 'settings.manage', schema: z.strictObject({ donationPurposes: categoryList, newsCategories: categoryList, libraryCategories: categoryList, galleryCategories: categoryList, eventCategories: categoryList, workingAreas: categoryList }) },
//   navigation: { permission: 'content.manage', schema: z.strictObject({ header: navList, footer: navList, legal: navList }) },
//   impact: {
//     permission: 'content.manage',
//     schema: z.strictObject({
//       isSample: bool,
//       items: z.array(z.strictObject({ label: text(80), source: z.enum(['manual', 'donationTotal', 'beneficiaries', 'volunteers', 'completedCampaigns', 'activeCampaigns', 'eventsHeld', 'donors']), value: z.coerce.number().min(0).max(1e12), prefix: optionalText(8), suffix: optionalText(12), visible: bool })).max(12),
//     }),
//   },
// };

// export const settingsRoutes = Router();
// settingsRoutes.get('/public', async (_req, res) => {
//   const [seo, navigation, taxonomies] = await Promise.all([getSetting('seo'), getSetting('navigation'), getSetting('taxonomies')]);
//   const org = await getOrganization();
//   const image = seo.defaultImage || org.logo;
//   return ok(res, { seo: { ...seo, imageUrl: image ? `/api/v1/media/${image}/content` : '' }, navigation, taxonomies, occasions: OCCASIONS });
// });
// settingsRoutes.get('/status', ...staff('settings.manage', 'backups.manage'), (_req, res) => ok(res, {
//   email: { configured: env.emailLive, sender: env.BREVO_SENDER_EMAIL, mode: env.emailLive ? 'Brevo' : 'Preview only: nothing is delivered' },
//   storage: { driver: env.storageDriver, persistent: env.storageDriver === 'cloudinary' },
//   backups: { scheduled: env.BACKUP_ENABLED, hourUtc: env.BACKUP_HOUR_UTC, retentionDays: env.BACKUP_RETENTION_DAYS },
//   environment: env.NODE_ENV,
// }));
// settingsRoutes.get('/manage/:key', ...staff(), async (req, res) => {
//   const config = Object.hasOwn(SETTINGS, req.params.key) ? SETTINGS[req.params.key] : null;
//   if (!config) throw notFound('Setting');
//   if (!hasPermission(req.user, config.permission)) throw forbidden();
//   return ok(res, await getSetting(req.params.key));
// });
// settingsRoutes.put('/manage/:key', ...staff(), async (req, res) => {
//   const { key } = req.params;
//   const config = Object.hasOwn(SETTINGS, key) ? SETTINGS[key] : null;
//   if (!config) throw notFound('Setting');
//   if (!hasPermission(req.user, config.permission)) throw forbidden();
//   const value = parse(config.schema, req.body);
//   if (key === 'seo') await assertPublicMedia([value.defaultImage]);
//   if (key === 'security' && value.requireStaff2FA && !req.user.twoFactorEnabled) throw badRequest('Turn on two-factor authentication for your own account first');
//   const before = await getSetting(key);
//   const saved = await saveSetting(key, value, req.user._id);
//   await audit(req, 'update', `setting:${key}`, key, { before, after: value });
//   return ok(res, saved, 'Settings saved');
// });

// /* ---------- homepage ---------- */
// export async function impactStats() {
//   const setting = await getSetting('impact');
//   const [donations, beneficiaries, volunteers, completed, active, events] = await Promise.all([
//     Donation.aggregate([{ $match: { status: DONATION_STATUS.VERIFIED } }, { $group: { _id: null, total: { $sum: '$amount' }, donors: { $addToSet: '$donorEmail' } } }]),
//     Campaign.aggregate([{ $match: { status: { $in: PUBLIC_CAMPAIGN_STATUS } } }, { $group: { _id: null, total: { $sum: '$beneficiaries' } } }]),
//     Volunteer.countDocuments({ status: 'Active' }),
//     Campaign.countDocuments({ status: 'Completed' }),
//     Campaign.countDocuments({ status: 'Published' }),
//     Event.countDocuments({ published: true, status: { $ne: 'Cancelled' }, endDate: { $lt: new Date() } }),
//   ]);
//   const live = { donationTotal: donations[0]?.total ?? 0, donors: donations[0]?.donors.length ?? 0, beneficiaries: beneficiaries[0]?.total ?? 0, volunteers, completedCampaigns: completed, activeCampaigns: active, eventsHeld: events };
//   const demo = Boolean(await Donation.exists({ isSample: true }));
//   return {
//     isSample: setting.isSample || demo,
//     items: setting.items.filter((i) => i.visible).map((i) => ({ label: i.label, prefix: i.prefix, suffix: i.suffix ?? '', value: i.source === 'manual' ? i.value : live[i.source] })),
//   };
// }

// const pick = async (section, model, filter, sort, populate, select) => {
//   if (section.featured?.length) {
//     const rows = await model.find({ ...filter, _id: { $in: section.featured } }).select(select).populate(populate);
//     const order = section.featured.map(String);
//     return rows.sort((a, b) => order.indexOf(String(a._id)) - order.indexOf(String(b._id)));
//   }
//   return model.find(filter).sort(sort).limit(section.limit).select(select).populate(populate);
// };
// const NEWS_CARD = 'title slug excerpt category publishedAt featuredImage isSample';

// async function sectionData(section) {
//   const published = { status: 'Published', publishedAt: { $lte: new Date() } };
//   switch (section.type) {
//     case 'stats': return impactStats();
//     case 'campaigns': {
//       if (section.featured?.length) {
//         const cards = await publicCards({ _id: { $in: section.featured } }, { limit: 12 });
//         const order = section.featured.map(String);
//         return cards.sort((a, b) => order.indexOf(String(a._id)) - order.indexOf(String(b._id)));
//       }
//       const featured = await publicCards({ status: 'Published', featured: true }, { limit: section.limit });
//       return featured.length ? featured : publicCards({ status: 'Published' }, { limit: section.limit });
//     }
//     case 'events': return (await pick(section, Event, { published: true, status: 'Scheduled', endDate: { $gte: new Date() } }, 'startDate', 'coverImage')).map(eventCard);
//     case 'news': return pick(section, News, { ...published, category: { $ne: 'Success Stories' } }, '-publishedAt', 'featuredImage', NEWS_CARD);
//     case 'stories': return pick(section, News, { ...published, category: 'Success Stories' }, '-publishedAt', 'featuredImage', NEWS_CARD);
//     case 'gallery': {
//       const albums = await pick(section, Gallery, { published: true }, 'displayOrder -createdAt', ['mediaItems', 'coverImage']);
//       return albums.flatMap((a) => a.mediaItems.filter((m) => m.resourceType === 'image' && m.visibility === 'public')).slice(0, 8);
//     }
//     case 'about': case 'intro': {
//       const org = await getOrganization();
//       return { introduction: org.introduction, mission: org.mission, vision: org.vision };
//     }
//     case 'occasions': return OCCASIONS;
//     default: return null;
//   }
// }

// export const homeRoutes = Router();
// homeRoutes.get('/', async (_req, res) => {
//   const sections = await HomeSection.find({ enabled: true }).sort('displayOrder createdAt').populate(['image', 'video', 'items.image']);
//   const data = await Promise.all(sections.map(sectionData));
//   return ok(res, sections.map((s, i) => ({ ...s.toJSON(), data: data[i] })));
// });
// /** Renders one section, enabled or not, exactly as the homepage would receive it. */
// homeRoutes.get('/manage/:id/preview', ...staff('content.manage'), validate({ params: idParam }), async (req, res) => {
//   const section = await HomeSection.findById(req.params.id).populate(['image', 'video', 'items.image']);
//   if (!section) throw notFound('Section');
//   return ok(res, { ...section.toJSON(), data: await sectionData(section) });
// });
// homeRoutes.use('/manage', manageRouter({
//   model: HomeSection, name: 'home-section', view: ['content.manage'], manage: ['content.manage'], searchFields: ['title'],
//   filters: { type: 'string', enabled: 'bool' }, defaultSort: 'displayOrder createdAt', orderable: true,
//   populate: ['image', 'video', 'items.image'], media: { image: ['image', 'items.image'], video: ['video'] },
//   schema: z.strictObject({
//     type: z.enum(SECTION_TYPES), eyebrow: optionalText(100), title: optionalText(200), description: optionalText(1500), image: optionalId, video: optionalId,
//     buttons: z.array(z.strictObject({ label: text(60), url: link, style: z.enum(['primary', 'secondary']) })).max(4).optional(),
//     items: z.array(z.strictObject({ title: text(150), description: optionalText(800), value: optionalText(60), url: link.optional(), image: optionalId })).max(24).optional(),
//     featured: idList(24).optional(), limit: int(1, 12).optional(), background: z.enum(['paper', 'white', 'tint', 'dark']).optional(),
//     enabled: bool.optional(), displayOrder: int().optional(),
//   }),
// }));



import { Router } from 'express';
import { z } from 'zod';
import { HomeSection, Campaign, Event, News, Gallery, Donation, Volunteer, Media } from '../models/index.js';
import { manageRouter } from '../controllers/crud.js';
import { getOrganization, getSetting, saveSetting } from '../services/settings.js';
import { publicCards } from '../services/campaigns.js';
import { assertPublicMedia } from '../services/media.js';
import { audit } from '../services/audit.js';
import { staff } from '../middleware/auth.js';
import { parse, validate } from '../middleware/validate.js';
import { DONATION_STATUS, OCCASIONS, PUBLIC_CAMPAIGN_STATUS, SECTION_TYPES } from '../config/constants.js';
import { hasPermission } from '../config/permissions.js';
import { env } from '../config/env.js';
import { ok } from '../utils/respond.js';
import { badRequest, forbidden, notFound } from '../utils/ApiError.js';
import { eventCard } from './events.js';
import { bool, colour, email, httpUrl, idList, idParam, int, link, money, objectId, optionalId, optionalText, text } from '../validators/common.js';

const MEDIA_PATHS = ['logo', 'footerLogo', 'favicon', 'founder.photo', 'awards.image', 'registrations.document', 'photos', 'donation.upiQr', 'receipt.signature'];

/* ---------- organisation ---------- */
const titled = (max = 30) => z.array(z.strictObject({ title: text(150), description: optionalText(600) })).max(max);
const optionalEmail = z.union([z.literal(''), email]);
export const organisationSchema = z.strictObject({
  name: text(150, 2), websiteName: optionalText(150), tagline: optionalText(250), description: optionalText(600),
  introduction: optionalText(5000), history: optionalText(8000), mission: optionalText(2000), vision: optionalText(2000),
  values: titled(), objectives: z.array(text(600)).max(40), approach: optionalText(5000), areasOfWork: titled(40),
  founder: z.strictObject({ name: optionalText(120), designation: optionalText(120), message: optionalText(5000), biography: optionalText(3000), photo: optionalId }),
  structure: titled(40),
  achievements: z.array(z.strictObject({ title: text(150), description: optionalText(600), year: optionalText(10) })).max(60),
  awards: z.array(z.strictObject({ title: text(150), description: optionalText(600), year: optionalText(10), image: optionalId })).max(60),
  registrations: z.array(z.strictObject({ label: text(120), number: optionalText(120), notes: optionalText(300), document: optionalId, visible: bool })).max(30),
  photos: idList(30), address: optionalText(500), phone: optionalText(30), email: optionalEmail, emergencyContact: optionalText(60), officeHours: optionalText(200),
  mapEmbedUrl: z.string().max(1000).refine((v) => v === '' || /^https:\/\/(www\.)?(google\.com\/maps\/embed|maps\.google\.com\/maps)/.test(v), 'Paste the embed address from Google Maps (Share > Embed a map)'),
  mapLink: httpUrl,
  social: z.strictObject({ facebook: httpUrl, instagram: httpUrl, x: httpUrl, youtube: httpUrl, linkedin: httpUrl, whatsapp: httpUrl }).partial(),
  logo: optionalId, footerLogo: optionalId, favicon: optionalId,
  colors: z.strictObject({ primary: colour, secondary: colour, accent: colour }),
  footerText: optionalText(800), copyrightText: optionalText(250), isSample: bool,
  donation: z.strictObject({
    upiId: z.union([z.literal(''), z.string().trim().regex(/^[\w.-]{2,}@[a-zA-Z][\w.-]{1,}$/, 'A UPI ID looks like name@bank')]),
    upiName: optionalText(150), upiQr: optionalId,
    bank: z.strictObject({
      accountHolder: optionalText(150), bankName: optionalText(150),
      accountNumber: z.union([z.literal(''), z.string().trim().regex(/^[A-Za-z0-9]{6,34}$/, 'Digits or letters only')]),
      ifsc: z.union([z.literal(''), z.string().trim().toUpperCase().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, 'IFSC looks like ABCD0123456')]),
      branch: optionalText(150), accountType: optionalText(40),
    }),
    instructions: optionalText(3000), minimumAmount: money, suggestedAmounts: z.array(money).max(8),
  }).partial(),
  tax: z.strictObject({ enabled80G: bool, statement: optionalText(1500), approvalNumber: optionalText(120) }),
  receipt: z.strictObject({ prefix: z.string().regex(/^[A-Za-z0-9]{1,12}$/, 'Up to 12 letters or digits'), signatoryName: optionalText(120), signatoryTitle: optionalText(120), signature: optionalId, footerNote: optionalText(600) }).partial(),
}).partial();

const FINANCE = ['donation', 'tax', 'receipt'];

export const organizationRoutes = Router();
organizationRoutes.get('/', async (_req, res) => {
  const org = (await getOrganization(MEDIA_PATHS)).toJSON();
  // Financial and receipt configuration is served only by the donation endpoints.
  const { donation: _d, receipt: _r, tax, registrations, ...pub } = org;
  return ok(res, {
    ...pub,
    // A registration with only a name (for example an ISO certificate) is still worth showing once marked visible.
    registrations: (registrations ?? []).filter((r) => r.visible),
    tax: tax?.enabled80G ? { enabled80G: true, statement: tax.statement } : { enabled80G: false },
  });
});
organizationRoutes.get('/manage', ...staff('organization.manage', 'finance.settings'), async (req, res) => {
  const org = (await getOrganization(MEDIA_PATHS)).toJSON();
  if (!hasPermission(req.user, 'finance.settings')) for (const key of FINANCE) delete org[key];
  return ok(res, org);
});
organizationRoutes.patch('/manage', ...staff('organization.manage', 'finance.settings'), async (req, res) => {
  const data = parse(organisationSchema, req.body);
  const keys = Object.keys(data);
  if (!keys.length) throw badRequest('Nothing to update');
  if (keys.some((k) => FINANCE.includes(k)) && !hasPermission(req.user, 'finance.settings')) throw forbidden('Only the Super Admin can change payment, receipt and tax settings');
  if (keys.some((k) => !FINANCE.includes(k)) && !hasPermission(req.user, 'organization.manage')) throw forbidden();
  await assertPublicMedia([data.logo, data.footerLogo, data.favicon, data.founder?.photo, ...(data.awards ?? []).map((a) => a.image), ...(data.photos ?? []), data.donation?.upiQr, data.receipt?.signature]);
  await assertPublicMedia((data.registrations ?? []).map((r) => r.document), ['raw', 'image']);
  const org = await getOrganization();
  const before = org.toObject();
  // Nested settings are merged so a partial form never erases sibling values.
  for (const [key, value] of Object.entries(data)) {
    if (['donation', 'receipt', 'social'].includes(key)) {
      for (const [child, v] of Object.entries(value)) org.set(`${key}.${child}`, v);
    } else org.set(key, value);
  }
  if (org.tax?.enabled80G && !(org.tax.statement && org.tax.approvalNumber)) throw badRequest('Enter the 80G statement and approval number before enabling it', [{ field: 'tax.statement', message: 'Required to show 80G wording' }]);
  await org.save();
  await audit(req, 'update', 'organization', org._id, { before: Object.fromEntries(keys.map((k) => [k, before[k]])), after: data });
  return ok(res, await getOrganization(MEDIA_PATHS), 'Saved');
});

/* ---------- settings ---------- */
const navList = z.array(z.strictObject({ label: text(60), url: link, visible: bool })).max(20);
const categoryList = z.array(text(80)).min(1, 'Keep at least one entry').max(60).refine((v) => new Set(v.map((x) => x.toLowerCase())).size === v.length, 'Entries must be unique');
export const SETTINGS = {
  seo: { permission: 'settings.manage', schema: z.strictObject({ titleSuffix: optionalText(80), defaultDescription: optionalText(320), defaultImage: optionalId, indexingEnabled: bool }) },
  security: { permission: 'security.manage', schema: z.strictObject({ requireStaff2FA: bool, maxFailedLogins: int(3, 20), lockMinutes: int(1, 1440) }) },
  notifications: { permission: 'settings.manage', schema: z.strictObject({ adminEmails: z.array(email).max(10), donationAlerts: bool, applicationAlerts: bool, inquiryAlerts: bool }) },
  taxonomies: { permission: 'settings.manage', schema: z.strictObject({ donationPurposes: categoryList, newsCategories: categoryList, libraryCategories: categoryList, galleryCategories: categoryList, eventCategories: categoryList, workingAreas: categoryList }) },
  navigation: { permission: 'content.manage', schema: z.strictObject({ header: navList, footer: navList, legal: navList }) },
  impact: {
    permission: 'content.manage',
    schema: z.strictObject({
      isSample: bool,
      items: z.array(z.strictObject({ label: text(80), source: z.enum(['manual', 'donationTotal', 'beneficiaries', 'volunteers', 'completedCampaigns', 'activeCampaigns', 'eventsHeld', 'donors']), value: z.coerce.number().min(0).max(1e12), prefix: optionalText(8), suffix: optionalText(12), visible: bool })).max(12),
    }),
  },
};

export const settingsRoutes = Router();
settingsRoutes.get('/public', async (_req, res) => {
  const [seo, navigation, taxonomies] = await Promise.all([getSetting('seo'), getSetting('navigation'), getSetting('taxonomies')]);
  const org = await getOrganization();
  const image = seo.defaultImage || org.logo;
  return ok(res, { seo: { ...seo, imageUrl: image ? `/api/v1/media/${image}/content` : '' }, navigation, taxonomies, occasions: OCCASIONS });
});
settingsRoutes.get('/status', ...staff('settings.manage', 'backups.manage'), (_req, res) => ok(res, {
  email: { configured: env.emailLive, sender: env.BREVO_SENDER_EMAIL, mode: env.emailLive ? 'Brevo' : 'Preview only: nothing is delivered' },
  storage: { driver: env.storageDriver, persistent: env.storageDriver === 'cloudinary' },
  backups: { scheduled: env.BACKUP_ENABLED, hourUtc: env.BACKUP_HOUR_UTC, retentionDays: env.BACKUP_RETENTION_DAYS },
  environment: env.NODE_ENV,
}));
settingsRoutes.get('/manage/:key', ...staff(), async (req, res) => {
  const config = Object.hasOwn(SETTINGS, req.params.key) ? SETTINGS[req.params.key] : null;
  if (!config) throw notFound('Setting');
  if (!hasPermission(req.user, config.permission)) throw forbidden();
  return ok(res, await getSetting(req.params.key));
});
settingsRoutes.put('/manage/:key', ...staff(), async (req, res) => {
  const { key } = req.params;
  const config = Object.hasOwn(SETTINGS, key) ? SETTINGS[key] : null;
  if (!config) throw notFound('Setting');
  if (!hasPermission(req.user, config.permission)) throw forbidden();
  const value = parse(config.schema, req.body);
  if (key === 'seo') await assertPublicMedia([value.defaultImage]);
  if (key === 'security' && value.requireStaff2FA && !req.user.twoFactorEnabled) throw badRequest('Turn on two-factor authentication for your own account first');
  const before = await getSetting(key);
  const saved = await saveSetting(key, value, req.user._id);
  await audit(req, 'update', `setting:${key}`, key, { before, after: value });
  return ok(res, saved, 'Settings saved');
});

/* ---------- homepage ---------- */
export async function impactStats() {
  const setting = await getSetting('impact');
  const [donations, beneficiaries, volunteers, completed, active, events] = await Promise.all([
    Donation.aggregate([{ $match: { status: DONATION_STATUS.VERIFIED } }, { $group: { _id: null, total: { $sum: '$amount' }, donors: { $addToSet: '$donorEmail' } } }]),
    Campaign.aggregate([{ $match: { status: { $in: PUBLIC_CAMPAIGN_STATUS } } }, { $group: { _id: null, total: { $sum: '$beneficiaries' } } }]),
    Volunteer.countDocuments({ status: 'Active' }),
    Campaign.countDocuments({ status: 'Completed' }),
    Campaign.countDocuments({ status: 'Published' }),
    Event.countDocuments({ published: true, status: { $ne: 'Cancelled' }, endDate: { $lt: new Date() } }),
  ]);
  const live = { donationTotal: donations[0]?.total ?? 0, donors: donations[0]?.donors.length ?? 0, beneficiaries: beneficiaries[0]?.total ?? 0, volunteers, completedCampaigns: completed, activeCampaigns: active, eventsHeld: events };
  const demo = Boolean(await Donation.exists({ isSample: true }));
  return {
    isSample: setting.isSample || demo,
    items: setting.items.filter((i) => i.visible).map((i) => ({ label: i.label, prefix: i.prefix, suffix: i.suffix ?? '', value: i.source === 'manual' ? i.value : live[i.source] })),
  };
}

const pick = async (section, model, filter, sort, populate, select) => {
  if (section.featured?.length) {
    const rows = await model.find({ ...filter, _id: { $in: section.featured } }).select(select).populate(populate);
    const order = section.featured.map(String);
    return rows.sort((a, b) => order.indexOf(String(a._id)) - order.indexOf(String(b._id)));
  }
  return model.find(filter).sort(sort).limit(section.limit).select(select).populate(populate);
};
/** Verified donors who did not ask for privacy, summed per person. Only name, total, date and photo leave the server. */
async function donorWall(section) {
  const rows = await Donation.aggregate([
    { $match: { status: DONATION_STATUS.VERIFIED, isAnonymous: false } },
    { $sort: { verifiedAt: -1 } },
    { $group: {
      _id: { $cond: [{ $eq: [{ $ifNull: ['$donorEmail', ''] }, ''] }, { $toString: '$_id' }, '$donorEmail'] },
      name: { $first: '$donorName' }, amount: { $sum: '$amount' }, gifts: { $sum: 1 }, lastAt: { $max: '$verifiedAt' }, photo: { $max: '$donorPhoto' },
    } },
    { $sort: section.sortBy === 'top' ? { amount: -1, lastAt: -1 } : { lastAt: -1 } },
    { $limit: section.limit || 12 },
  ]);
  const photos = await Media.find({ _id: { $in: rows.map((r) => r.photo).filter(Boolean) }, visibility: 'public' });
  const byId = new Map(photos.map((p) => [String(p._id), p.toJSON()]));
  return rows.map((r) => ({ name: r.name, amount: r.amount, gifts: r.gifts, date: r.lastAt, photo: byId.get(String(r.photo)) ?? null }));
}
const NEWS_CARD = 'title slug excerpt category publishedAt featuredImage isSample';

async function sectionData(section) {
  const published = { status: 'Published', publishedAt: { $lte: new Date() } };
  switch (section.type) {
    case 'stats': return impactStats();
    case 'campaigns': {
      if (section.featured?.length) {
        const cards = await publicCards({ _id: { $in: section.featured } }, { limit: 12 });
        const order = section.featured.map(String);
        return cards.sort((a, b) => order.indexOf(String(a._id)) - order.indexOf(String(b._id)));
      }
      // Every campaign marked as featured is shown, so the homepage can present them as a slider.
      const featured = await publicCards({ status: 'Published', featured: true }, { limit: 20 });
      return featured.length ? featured : publicCards({ status: 'Published' }, { limit: section.limit });
    }
    case 'events': {
      const upcoming = { published: true, status: 'Scheduled', endDate: { $gte: new Date() } };
      if (!section.featured?.length) {
        const marked = await Event.find({ ...upcoming, featured: true }).sort('startDate').limit(20).populate('coverImage');
        if (marked.length) return marked.map(eventCard);
      }
      return (await pick(section, Event, upcoming, 'startDate', 'coverImage')).map(eventCard);
    }
    case 'news': {
      const articles = { ...published, category: { $ne: 'Success Stories' } };
      if (!section.featured?.length) {
        const marked = await News.find({ ...articles, featured: true }).sort('-publishedAt').limit(20).select(NEWS_CARD).populate('featuredImage');
        if (marked.length) return marked;
      }
      return pick(section, News, articles, '-publishedAt', 'featuredImage', NEWS_CARD);
    }
    case 'stories': return pick(section, News, { ...published, category: 'Success Stories' }, '-publishedAt', 'featuredImage', NEWS_CARD);
    case 'gallery': {
      const albums = await pick(section, Gallery, { published: true }, 'displayOrder -createdAt', ['mediaItems', 'coverImage']);
      return albums.flatMap((a) => a.mediaItems.filter((m) => m.resourceType === 'image' && m.visibility === 'public')).slice(0, 8);
    }
    case 'about': case 'intro': {
      const org = await getOrganization();
      return { introduction: org.introduction, mission: org.mission, vision: org.vision };
    }
    case 'donors': return donorWall(section);
    case 'occasions': return OCCASIONS;
    default: return null;
  }
}

export const homeRoutes = Router();
homeRoutes.get('/', async (_req, res) => {
  const sections = await HomeSection.find({ enabled: true }).sort('displayOrder createdAt').populate(['image', 'video', 'items.image', 'reels.video', 'reels.cover']);
  const data = await Promise.all(sections.map(sectionData));
  return ok(res, sections.map((s, i) => ({ ...s.toJSON(), data: data[i] })));
});
/** Renders one section, enabled or not, exactly as the homepage would receive it. */
homeRoutes.get('/manage/:id/preview', ...staff('content.manage'), validate({ params: idParam }), async (req, res) => {
  const section = await HomeSection.findById(req.params.id).populate(['image', 'video', 'items.image', 'reels.video', 'reels.cover']);
  if (!section) throw notFound('Section');
  return ok(res, { ...section.toJSON(), data: await sectionData(section) });
});
homeRoutes.use('/manage', manageRouter({
  model: HomeSection, name: 'home-section', view: ['content.manage'], manage: ['content.manage'], searchFields: ['title'],
  filters: { type: 'string', enabled: 'bool' }, defaultSort: 'displayOrder createdAt', orderable: true,
  populate: ['image', 'video', 'items.image', 'reels.video', 'reels.cover'], media: { image: ['image', 'items.image', 'reels.cover'], video: ['video', 'reels.video'] },
  schema: z.strictObject({
    type: z.enum(SECTION_TYPES), eyebrow: optionalText(100), title: optionalText(200), description: optionalText(1500), image: optionalId, video: optionalId,
    buttons: z.array(z.strictObject({ label: text(60), url: link, style: z.enum(['primary', 'secondary']) })).max(4).optional(),
    items: z.array(z.strictObject({ title: text(150), description: optionalText(800), value: optionalText(60), url: link.optional(), image: optionalId })).max(24).optional(),
    reels: z.array(z.strictObject({ title: optionalText(150), video: objectId, cover: optionalId, url: link.or(z.literal('')).optional() })).max(5, 'At most 5 reels').optional(),
    reviewsUrl: link.or(z.literal('')).optional(), reviewWriteUrl: link.or(z.literal('')).optional(),
    rating: z.number().min(0).max(5).nullable().optional(), reviewCount: z.number().int().min(0).max(10000000).nullable().optional(),
    featured: idList(24).optional(), limit: int(1, 12).optional(), sortBy: z.enum(['recent', 'top']).optional(), background: z.enum(['paper', 'white', 'tint', 'dark']).optional(),
    enabled: bool.optional(), displayOrder: int().optional(),
  }),
}));