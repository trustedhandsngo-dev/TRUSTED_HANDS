import { Campaign, Donation, Volunteer } from '../models/index.js';
import { DONATION_STATUS, PUBLIC_CAMPAIGN_STATUS } from '../config/constants.js';

export const isAccepting = (c) => c.status === 'Published' && (!c.endDate || new Date(c.endDate).getTime() + 86400000 > Date.now());

/** The only source of campaign totals: an aggregation over verified donations. */
export async function totalsByCampaign(ids) {
  const match = { status: DONATION_STATUS.VERIFIED, campaign: ids ? { $in: ids } : { $ne: null } };
  const rows = await Donation.aggregate([
    { $match: match },
    { $group: { _id: '$campaign', raised: { $sum: '$amount' }, donations: { $sum: 1 }, donors: { $addToSet: '$donorEmail' } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), { raised: Math.round(r.raised * 100) / 100, donations: r.donations, donors: r.donors.length }]));
}

export async function withTotals(campaigns) {
  const ids = campaigns.map((c) => c._id);
  const [totals, volunteers] = await Promise.all([
    totalsByCampaign(ids),
    Volunteer.aggregate([
      { $match: { status: 'Active', assignedCampaigns: { $in: ids } } },
      { $unwind: '$assignedCampaigns' },
      { $group: { _id: '$assignedCampaigns', n: { $sum: 1 } } },
    ]),
  ]);
  const volunteerCount = new Map(volunteers.map((v) => [String(v._id), v.n]));
  return campaigns.map((doc) => {
    const c = doc.toJSON ? doc.toJSON() : doc;
    const t = totals.get(String(c._id)) ?? { raised: 0, donations: 0, donors: 0 };
    return {
      ...c,
      raisedAmount: t.raised,
      donationCount: t.donations,
      donorCount: t.donors,
      progress: c.targetAmount ? Math.round((t.raised / c.targetAmount) * 1000) / 10 : 0,
      volunteerCount: volunteerCount.get(String(c._id)) ?? 0,
      acceptingDonations: isAccepting(c),
    };
  });
}

const CARD = 'title slug shortDescription targetAmount status featured coverImage category startDate endDate createdAt isSample';
const cardPopulate = [{ path: 'coverImage' }, { path: 'category', select: 'name slug' }];

export async function publicCards(filter = {}, { sort = '-featured -createdAt', limit = 12, skip = 0 } = {}) {
  const rows = await Campaign.find({ status: { $in: PUBLIC_CAMPAIGN_STATUS }, ...filter }).select(CARD).sort(sort).skip(skip).limit(limit).populate(cardPopulate);
  return withTotals(rows);
}
export { cardPopulate };
