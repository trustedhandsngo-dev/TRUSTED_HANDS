import { Setting, OrganizationInfo } from '../models/index.js';

export const SETTING_DEFAULTS = Object.freeze({
  seo: { titleSuffix: '', defaultDescription: '', defaultImage: null, indexingEnabled: true },
  security: { requireStaff2FA: false, maxFailedLogins: 5, lockMinutes: 15 },
  notifications: { adminEmails: [], donationAlerts: true, applicationAlerts: true, inquiryAlerts: true },
  taxonomies: {
    donationPurposes: ['General Donation', 'Child Welfare', 'Education', 'Women Empowerment', 'Healthcare', 'Tree Plantation', 'Animal Welfare', 'Tribal Welfare', 'Environmental Sustainability', 'Other Campaigns'],
    newsCategories: ['Success Stories', 'Project Completion', 'Government Schemes', 'NGO Meeting Updates', 'Community Activities', 'Press Releases', 'Awareness Articles', 'Announcements', 'Volunteer Stories'],
    libraryCategories: ['Annual Reports', 'Project Reports', 'Awareness Posters', 'Government Schemes', 'NGO Registration Documents', 'Financial Reports', 'Publications', 'Brochures', 'Policies', 'Other'],
    galleryCategories: ['Campaigns', 'Events', 'Community', 'Volunteers'],
    eventCategories: ['Health Camp', 'Awareness Drive', 'Plantation Drive', 'Fundraiser', 'Training', 'Community Meet'],
    workingAreas: ['Field work', 'Office support', 'Remote / online', 'Events', 'Any'],
  },
  navigation: {
    header: [
      { label: 'About', url: '/about', visible: true },
      { label: 'Campaigns', url: '/campaigns', visible: true },
      { label: 'Events', url: '/events', visible: true },
      { label: 'Volunteer', url: '/volunteer', visible: true },
      { label: 'News', url: '/news', visible: true },
      { label: 'Gallery', url: '/gallery', visible: true },
      { label: 'Library', url: '/library', visible: true },
      { label: 'Contact', url: '/contact', visible: true },
    ],
    footer: [
      { label: 'About us', url: '/about', visible: true },
      { label: 'Campaigns', url: '/campaigns', visible: true },
      { label: 'Donate', url: '/donate', visible: true },
      { label: 'Volunteer', url: '/volunteer', visible: true },
      { label: 'Digital library', url: '/library', visible: true },
      { label: 'Contact', url: '/contact', visible: true },
    ],
    legal: [
      { label: 'Privacy Policy', url: '/privacy-policy', visible: true },
      { label: 'Terms', url: '/terms', visible: true },
      { label: 'Donation Policy', url: '/donation-policy', visible: true },
      { label: 'Refund Policy', url: '/refund-policy', visible: true },
      { label: 'Volunteer Guidelines', url: '/volunteer-guidelines', visible: true },
      { label: 'Disclaimer', url: '/disclaimer', visible: true },
      { label: 'FAQ', url: '/faq', visible: true },
    ],
  },
  impact: {
    isSample: false,
    items: [
      { label: 'Verified donations', source: 'donationTotal', value: 0, prefix: '₹', visible: true },
      { label: 'People supported', source: 'beneficiaries', value: 0, prefix: '', visible: true },
      { label: 'Volunteers', source: 'volunteers', value: 0, prefix: '', visible: true },
      { label: 'Campaigns completed', source: 'completedCampaigns', value: 0, prefix: '', visible: true },
      { label: 'Active campaigns', source: 'activeCampaigns', value: 0, prefix: '', visible: false },
      { label: 'Events conducted', source: 'eventsHeld', value: 0, prefix: '', visible: false },
      { label: 'Communities reached', source: 'manual', value: 0, prefix: '', visible: false },
    ],
  },
});

export const DEFAULT_ORGANIZATION_NAME = 'Your Organisation';

export async function getSetting(key) {
  const record = await Setting.findOne({ key }).lean();
  return { ...structuredClone(SETTING_DEFAULTS[key] ?? {}), ...(record?.value ?? {}) };
}

export async function saveSetting(key, value, userId) {
  await Setting.findOneAndUpdate({ key }, { value, updatedBy: userId }, { upsert: true, runValidators: true });
  return getSetting(key);
}

/** Returns the organization record, creating a neutral default on first use. */
export async function getOrganization(populate = '') {
  let query = OrganizationInfo.findOne({ singleton: 'main' });
  if (populate) query = query.populate(populate);
  const found = await query;
  if (found) return found;
  await OrganizationInfo.updateOne({ singleton: 'main' }, { $setOnInsert: { name: DEFAULT_ORGANIZATION_NAME } }, { upsert: true });
  return getOrganization(populate);
}
