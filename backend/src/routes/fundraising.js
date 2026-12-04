import { Router } from 'express';
import { z } from 'zod';
import { Campaign, CampaignCategory, DonationPackage, Donation, News, Volunteer } from '../models/index.js';
import { manageRouter } from '../controllers/crud.js';
import { staff } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { withTotals, publicCards, cardPopulate } from '../services/campaigns.js';
import { audit } from '../services/audit.js';
import { hasPermission } from '../config/permissions.js';
import { CAMPAIGN_STATUS, PUBLIC_CAMPAIGN_STATUS, DONATION_STATUS, OCCASIONS } from '../config/constants.js';
import { ok, paged } from '../utils/respond.js';
import { allOf, parsePaging, searchFilter } from '../utils/query.js';
import { badRequest, conflict, notFound } from '../utils/ApiError.js';
import { bool, int, money, objectId, optionalId, idList, idParam, optionalDate, optionalText, text } from '../validators/common.js';

/* ---------- categories ---------- */
export const categoryRoutes = Router();
categoryRoutes.get('/', async (_req, res) => {
  const [categories, counts] = await Promise.all([
    CampaignCategory.find({ active: true }).sort('displayOrder name').populate('image'),
    Campaign.aggregate([{ $match: { status: { $in: PUBLIC_CAMPAIGN_STATUS } } }, { $group: { _id: '$category', n: { $sum: 1 } } }]),
  ]);
  const byId = new Map(counts.map((c) => [String(c._id), c.n]));
  return ok(res, categories.map((c) => ({ ...c.toJSON(), campaignCount: byId.get(String(c._id)) ?? 0 })));
});
categoryRoutes.use('/manage', manageRouter({
  model: CampaignCategory, name: 'campaign-category', view: ['campaigns.view'], manage: ['campaigns.manage'],
  searchFields: ['name'], filters: { active: 'bool' }, defaultSort: 'displayOrder name', sortable: ['name', 'displayOrder'],
  populate: 'image', slugFrom: 'name', orderable: true, media: { image: ['image'] },
  schema: z.strictObject({ name: text(80, 2), slug: optionalText(100), description: optionalText(600), image: optionalId, active: bool.optional(), displayOrder: int().optional() }),
  beforeDelete: async (doc, req) => {
    const used = await Campaign.countDocuments({ category: doc._id });
    if (!used) return;
    const target = req.query.reassignTo;
    if (!target) throw conflict(`${used} campaign(s) use this category. Choose a category to move them to, or deactivate it.`);
    if (String(target) === String(doc._id) || !/^[a-f0-9]{24}$/i.test(target) || !(await CampaignCategory.exists({ _id: target }))) throw badRequest('Choose a different, existing category');
    await Campaign.updateMany({ category: doc._id }, { category: target });
  },
}));

/* ---------- donation packages ---------- */
export const packageRoutes = Router();
packageRoutes.get('/', async (req, res) => {
  const filter = { active: true };
  if (typeof req.query.campaign === 'string' && /^[a-f0-9]{24}$/i.test(req.query.campaign)) filter.campaign = { $in: [req.query.campaign, null] };
  const rows = await DonationPackage.find(filter).sort('displayOrder unitAmount').limit(60).populate('image').populate({ path: 'campaign', select: 'title slug status endDate' });
  return ok(res, rows.filter((p) => !p.campaign || p.campaign.status === 'Published'));
});
packageRoutes.use('/manage', manageRouter({
  model: DonationPackage, name: 'donation-package', view: ['campaigns.view'], manage: ['campaigns.manage'],
  searchFields: ['name'], filters: { active: 'bool', campaign: 'id', occasion: 'string' }, defaultSort: 'displayOrder unitAmount',
  populate: ['image', { path: 'campaign', select: 'title' }], orderable: true, media: { image: ['image'] },
  schema: z.strictObject({
    name: text(150), description: optionalText(600), unitAmount: money, unitLabel: optionalText(40), allowQuantity: bool.optional(),
    campaign: optionalId, occasion: z.enum(['', ...OCCASIONS]).optional(), image: optionalId, active: bool.optional(), displayOrder: int().optional(),
  }),
}));

/* ---------- campaigns ---------- */
const campaignBase = z.strictObject({
  title: text(180, 3), slug: optionalText(100), category: objectId, shortDescription: text(500, 10),
  fullDescription: optionalText(30000), problemStatement: optionalText(5000), coverImage: optionalId,
  galleryImages: idList(60).optional(), videos: idList(10).optional(), targetAmount: money,
  startDate: optionalDate, endDate: optionalDate, status: z.enum(CAMPAIGN_STATUS).optional(), featured: bool.optional(),
  objectives: z.array(text(600)).max(30).optional(),
  impactInformation: z.array(z.strictObject({ amount: money, description: text(300) })).max(20).optional(),
  updates: z.array(z.strictObject({ title: text(180), body: optionalText(5000), date: optionalDate, image: optionalId })).max(100).optional(),
  beneficiaries: int().optional(), seoTitle: optionalText(180), seoDescription: optionalText(320),
});

function checkCampaign(_req, data, existing) {
  const value = (k) => (data[k] === undefined ? existing?.[k] : data[k]);
  if (value('startDate') && value('endDate') && new Date(value('endDate')) < new Date(value('startDate'))) {
    throw badRequest('The end date is before the start date', [{ field: 'endDate', message: 'Must be after the start date' }]);
  }
  if (value('status') === 'Published' && !value('coverImage')) throw badRequest('Add a cover image before publishing', [{ field: 'coverImage', message: 'Required to publish' }]);
}

export const campaignRoutes = Router();

campaignRoutes.get('/', async (req, res) => {
  const paging = parsePaging(req.query, { defaultLimit: 9, maxLimit: 48 });
  const parts = [{ status: { $in: PUBLIC_CAMPAIGN_STATUS } }, searchFilter(req.query.search, ['title', 'shortDescription'])];
  if (typeof req.query.category === 'string' && req.query.category) {
    const category = await CampaignCategory.findOne({ slug: req.query.category });
    parts.push({ category: category?._id ?? null });
  }
  if (PUBLIC_CAMPAIGN_STATUS.includes(req.query.status)) parts.push({ status: req.query.status });
  const filter = allOf(...parts);
  const sorts = { newest: { createdAt: -1 }, ending: { endSort: 1 }, target: { targetAmount: -1 }, funded: { raised: -1 }, featured: { featured: -1, createdAt: -1 } };
  const sort = sorts[req.query.sort] ?? sorts.featured;
  const [ids, total] = await Promise.all([
    Campaign.aggregate([
      { $match: filter },
      { $lookup: { from: 'donations', let: { id: '$_id' }, pipeline: [{ $match: { $expr: { $eq: ['$campaign', '$$id'] }, status: DONATION_STATUS.VERIFIED } }, { $group: { _id: null, total: { $sum: '$amount' } } }], as: 'sum' } },
      { $addFields: { raised: { $ifNull: [{ $first: '$sum.total' }, 0] }, endSort: { $ifNull: ['$endDate', new Date('9999-01-01')] } } },
      { $sort: { ...sort, _id: 1 } }, { $skip: paging.skip }, { $limit: paging.limit }, { $project: { _id: 1 } },
    ]),
    Campaign.countDocuments(filter),
  ]);
  const cards = await publicCards({ _id: { $in: ids.map((r) => r._id) } }, { limit: paging.limit });
  const order = new Map(ids.map((r, i) => [String(r._id), i]));
  cards.sort((a, b) => order.get(String(a._id)) - order.get(String(b._id)));
  return paged(res, { items: cards, meta: { page: paging.page, limit: paging.limit, total, pages: Math.max(1, Math.ceil(total / paging.limit)) } });
});

/** Compact list for donation and registration forms. */
campaignRoutes.get('/options', async (_req, res) => {
  const rows = await Campaign.find({ status: 'Published', $or: [{ endDate: null }, { endDate: { $gte: new Date(Date.now() - 86400000) } }] }).select('title slug').sort('title').limit(300);
  return ok(res, rows);
});

campaignRoutes.use('/manage', (() => {
  const router = Router();
  router.get('/:id/performance', ...staff('campaigns.view'), validate({ params: idParam }), async (req, res) => {
    const campaign = await Campaign.findById(req.params.id);
    if (!campaign) throw notFound('Campaign');
    const [summary] = await withTotals([campaign]);
    const [byStatus, monthly, donations, volunteers] = await Promise.all([
      Donation.aggregate([{ $match: { campaign: campaign._id } }, { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$amount' } } }]),
      Donation.aggregate([{ $match: { campaign: campaign._id, status: DONATION_STATUS.VERIFIED } }, { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$verifiedAt', timezone: 'Asia/Kolkata' } }, amount: { $sum: '$amount' }, count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
      Donation.find({ campaign: campaign._id }).sort('-createdAt').limit(50).select('donationReferenceId donorName donorEmail amount status createdAt isAnonymous'),
      Volunteer.find({ assignedCampaigns: campaign._id }).select('fullName email status').limit(200),
    ]);
    const full = hasPermission(req.user, 'donations.view');
    return ok(res, {
      summary, byStatus, monthly,
      donations: donations.map((d) => (full ? d.toJSON() : { _id: d._id, donationReferenceId: d.donationReferenceId, amount: d.amount, status: d.status, createdAt: d.createdAt, donorName: d.isAnonymous ? 'Anonymous' : 'Donor' })),
      volunteers: hasPermission(req.user, 'volunteers.view') || hasPermission(req.user, 'campaigns.manage') ? volunteers.map((v) => ({ _id: v._id, fullName: v.fullName, status: v.status, ...(hasPermission(req.user, 'volunteers.view') && { email: v.email }) })) : [],
    });
  });
  router.get('/volunteer-options', ...staff('campaigns.manage', 'volunteers.manage'), async (_req, res) =>
    ok(res, await Volunteer.find({ status: 'Active' }).select('fullName').sort('fullName').limit(1000)));
  router.put('/:id/volunteers', ...staff('campaigns.manage', 'volunteers.manage'), validate({ params: idParam, body: z.strictObject({ ids: idList(1000) }) }), async (req, res) => {
    const campaign = await Campaign.findById(req.params.id);
    if (!campaign) throw notFound('Campaign');
    await Volunteer.updateMany({ assignedCampaigns: campaign._id, _id: { $nin: req.body.ids } }, { $pull: { assignedCampaigns: campaign._id } });
    await Volunteer.updateMany({ _id: { $in: req.body.ids } }, { $addToSet: { assignedCampaigns: campaign._id } });
    await audit(req, 'assign-volunteers', 'campaign', campaign._id, { metadata: { count: req.body.ids.length } });
    return ok(res, {}, 'Volunteer assignments saved');
  });
  router.use(manageRouter({
    model: Campaign, name: 'campaign', view: ['campaigns.view'], manage: ['campaigns.manage'],
    searchFields: ['title', 'shortDescription'], filters: { status: 'string', category: 'id', featured: 'bool' },
    sortable: ['title', 'createdAt', 'targetAmount', 'endDate', 'status'], slugFrom: 'title',
    populate: ['coverImage', 'galleryImages', 'videos', 'updates.image', { path: 'category', select: 'name slug' }],
    listPopulate: cardPopulate, decorate: withTotals,
    media: { image: ['coverImage', 'galleryImages', 'updates.image'], video: ['videos'] },
    schema: campaignBase, check: checkCampaign,
    prepare: async (data) => {
      if (data.category && !(await CampaignCategory.exists({ _id: data.category }))) throw badRequest('Choose an existing category');
      return data;
    },
    beforeDelete: async (doc) => {
      if (await Donation.exists({ campaign: doc._id })) throw conflict('This campaign has donation records and cannot be deleted. Archive it instead.');
    },
    after: async (doc, { action }) => {
      if (action !== 'delete') return;
      await Promise.all([
        Volunteer.updateMany({}, { $pull: { assignedCampaigns: doc._id } }),
        DonationPackage.updateMany({ campaign: doc._id }, { active: false }),
      ]);
    },
  }));
  return router;
})());

campaignRoutes.get('/:slug', async (req, res) => {
  const campaign = await Campaign.findOne({ slug: req.params.slug, status: { $in: PUBLIC_CAMPAIGN_STATUS } })
    .select('-createdBy -updatedBy').populate(['coverImage', 'galleryImages', 'videos', 'updates.image', { path: 'category', select: 'name slug' }]);
  if (!campaign) throw notFound('Campaign');
  const [summary] = await withTotals([campaign]);
  const [related, news, packages] = await Promise.all([
    publicCards({ category: campaign.category?._id, _id: { $ne: campaign._id } }, { limit: 3 }),
    News.find({ campaign: campaign._id, status: 'Published', publishedAt: { $lte: new Date() } }).sort('-publishedAt').limit(4).select('title slug excerpt publishedAt featuredImage').populate('featuredImage'),
    DonationPackage.find({ campaign: campaign._id, active: true }).sort('displayOrder unitAmount').populate('image'),
  ]);
  return ok(res, { campaign: summary, related, news, packages });
});
