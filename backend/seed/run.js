import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import {
  AdminRecord, Attendance, Campaign, CampaignCategory, Counter, Donation, DonationPackage, Event, EventRegistration, Gallery, HomeSection, Inquiry,
  LibraryDocument, Media, News, OrganizationInfo, Receipt, Setting, StaffRecord, TeamMember, User, Volunteer, VolunteerApplication, VolunteerTask,
} from '../src/models/index.js';
import { createMedia, findUsage, deleteMedia } from '../src/services/media.js';
import { issueReceipt, ensureCounter, financialYear } from '../src/services/receipts.js';
import { ensureDefaults } from '../src/services/bootstrap.js';
import { getOrganization } from '../src/services/settings.js';
import { hashPassword } from '../src/services/auth.js';
import { toSlug } from '../src/utils/slug.js';
import * as data from './data.js';

const asset = (name) => new URL(`../seed-assets/${name}`, import.meta.url);
const DAY = 86400000;
const daysFromNow = (days, hourUtc = 4.5) => {
  const date = new Date(Date.now() + days * DAY);
  date.setUTCHours(Math.floor(hourUtc), (hourUtc % 1) * 60, 0, 0);
  return date;
};
/* Date-only fields are stored the way the dashboard's date inputs send them. */
const istDay = (date) => new Date(date.getTime() + 19800000).toISOString().slice(0, 10);
const dayFromNow = (days) => new Date(`${istDay(daysFromNow(days))}T00:00:00Z`);
const SAMPLE_DOMAIN = 'sample.invalid';

async function upload(file, altText, { purpose = 'content', category = 'Sample' } = {}) {
  return createMedia({ buffer: await readFile(asset(file)), originalname: file }, { purpose, altText, category, isSample: true });
}

const ALT = {
  hero: 'Illustration of volunteers and neighbours planting a sapling', education: 'Illustration of a teacher with children beside a chalkboard',
  health: 'Illustration of families at a community health centre', trees: 'Illustration of two people planting saplings',
  river: 'Illustration of people cleaning the edge of a pond', animals: 'Illustration of a volunteer feeding two dogs',
  food: 'Illustration of meals being served at a long table', tribal: 'Illustration of a community gathering in the hills',
  relief: 'Illustration of relief supplies being handed over', women: 'Illustration of women at a tailoring session',
  water: 'Illustration of people collecting clean water', community: 'Illustration of a community meeting', event: 'Illustration of an evening community event',
};

/** Refuses to mix demonstration records into a site that already holds real content. */
export async function sampleBlocker() {
  if (await Media.exists({ isSample: true })) return 'Sample content is already present. Run `npm run seed -- --remove` first to recreate it.';
  const org = await getOrganization();
  const edited = !org.isSample && org.name !== 'Your Organisation';
  if (edited || (await Campaign.exists({ isSample: { $ne: true } })) || (await Donation.exists({ isSample: { $ne: true } }))) {
    return 'This database already holds real content, so sample content was not added. Pass --force only if you are sure.';
  }
  return null;
}

export async function seedSample({ activity = false, log = () => {} } = {}) {
  await ensureDefaults();

  const media = {};
  for (const [name, alt] of Object.entries(ALT)) media[name] = await upload(`${name}.jpg`, alt);
  for (let i = 1; i <= 5; i += 1) media[`person-${i}`] = await upload(`person-${i}.jpg`, 'Placeholder portrait illustration');
  media.logo = await upload('logo.png', 'Sample leaf logo');
  media.favicon = await upload('favicon.png', 'Sample leaf icon');
  media.qr = await upload('sample-qr.png', 'Sample QR code that cannot receive payments');
  media.signature = await upload('signature.png', 'Sample signature');
  media.videoField = await upload('video-field.mp4', 'Sample field activity video');
  media.videoCommunity = await upload('video-community.mp4', 'Sample community video');
  log('Sample media uploaded');

  const org = await getOrganization();
  org.set({ ...data.ORGANIZATION, isSample: true, logo: media.logo._id, footerLogo: media.logo._id, favicon: media.favicon._id, photos: [media.community._id, media.hero._id] });
  org.set('founder.photo', media['person-1']._id);
  org.set('donation', { ...data.DONATION_SETTINGS, upiQr: media.qr._id });
  org.set('receipt', { prefix: 'SAMPLE', signatoryName: 'Sample Signatory', signatoryTitle: 'Placeholder', signature: media.signature._id, footerNote: 'Demonstration receipt. Not valid for any legal or tax purpose.' });
  await org.save();

  const categories = {};
  for (const [index, [name, image, description]] of data.CATEGORIES.entries()) {
    categories[name] = await CampaignCategory.findOneAndUpdate(
      { name },
      { $setOnInsert: { name, slug: toSlug(name), description, image: media[image]._id, displayOrder: index, isSample: true } },
      { upsert: true, returnDocument: 'after' },
    );
    // Categories created by the defaults have no picture yet.
    if (!categories[name].image) await CampaignCategory.updateOne({ _id: categories[name]._id }, { image: media[image]._id });
  }

  const campaigns = {};
  for (const [index, [title, category, image, targetAmount, status, featured, start, end, summary]] of data.CAMPAIGNS.entries()) {
    campaigns[title] = await Campaign.create({
      title, slug: toSlug(title), category: categories[category]._id, targetAmount, status, featured,
      shortDescription: summary,
      fullDescription: `${summary}\n\n## About this sample campaign\nThis text shows how a campaign story will appear. Describe the plan, who takes part, how money is used and how progress will be reported.\n\n- A clear activity plan\n- Named coordinators\n- Regular updates`,
      problemStatement: 'Sample problem statement: explain the need in plain words, using facts you can support.',
      coverImage: media[image]._id,
      galleryImages: [media[image]._id, media.community._id],
      videos: index < 2 ? [media.videoField._id] : [],
      startDate: dayFromNow(start), endDate: dayFromNow(end),
      objectives: ['Plan activities with the community', 'Deliver in small, visible steps', 'Report what was spent and what was done'],
      impactInformation: [
        { amount: 500, description: 'Sample: supports a small part of one activity' },
        { amount: 2500, description: 'Sample: supports materials for one session' },
      ],
      updates: status === 'Draft' ? [] : [{ title: 'Planning completed', body: 'Sample update: coordinators and a timetable are in place.', date: dayFromNow(Math.min(start + 7, -1)), image: media.community._id }],
      beneficiaries: status === 'Draft' ? 0 : 40 + index * 15,
      isSample: true,
    });
  }

  await DonationPackage.insertMany(data.PACKAGES.map(([name, description, unitAmount, unitLabel, campaign, occasion, image], index) => ({
    name, description, unitAmount, unitLabel, occasion, image: media[image]._id, campaign: campaign ? campaigns[campaign]._id : null, displayOrder: index, isSample: true,
  })));
  log('Campaigns and packages created');

  await TeamMember.insertMany(data.TEAM.map(([name, designation, group, department, photo], index) => ({
    name, designation, group, department, photograph: media[photo]._id, biography: 'Placeholder biography. Replace with the real person’s role and background.', displayOrder: index, isSample: true,
  })));

  await StaffRecord.insertMany(data.STAFF.map(([fullName, employeeCode, designation, department, employmentType, status, joined]) => ({
    fullName, employeeCode, designation, department, employmentType, status, joinedOn: dayFromNow(joined),
    email: `${toSlug(fullName)}@${SAMPLE_DOMAIN}`, phone: '+91 90000 00000', notes: 'Demonstration record. This person does not exist.', isSample: true,
  })));
  await AdminRecord.insertMany(data.ADMIN_RECORDS.map(([title, recordType, referenceNumber, recorded]) => ({
    title, recordType, referenceNumber, recordDate: dayFromNow(recorded), description: 'Demonstration record with no legal standing.', isSample: true,
  })));

  const events = [];
  for (const [index, [title, category, image, offset, hours, capacity, summary]] of data.EVENTS.entries()) {
    const startDate = daysFromNow(offset);
    events.push(await Event.create({
      title, slug: toSlug(title), category, shortDescription: summary,
      description: `${summary}\n\n## What to expect\nSample event details. Describe the agenda, what participants should bring and whom to contact.`,
      coverImage: media[image]._id, gallery: offset < 0 ? [media[image]._id, media.community._id] : [],
      startDate, endDate: new Date(startDate.getTime() + hours * 3600000),
      location: 'Sample Community Hall', address: 'Sample address, Sample City', capacity,
      registrationEnabled: offset > 0, registrationDeadline: offset > 0 ? new Date(startDate.getTime() - DAY) : undefined,
      status: offset < 0 ? 'Completed' : 'Scheduled', published: true, featured: index === 0,
      speakers: index === 0 ? [{ name: 'Sample Speaker', title: 'Placeholder', bio: 'Replace with a real speaker.', photo: media['person-4']._id }] : [],
      isSample: true,
    }));
  }

  await News.insertMany(data.NEWS.map(([title, category, image, ago, excerpt], index) => ({
    title, slug: toSlug(title), category, excerpt,
    content: `${excerpt}\n\n## What happened\nThis is demonstration writing. A real article should say who was involved, what was done, when it happened and what comes next.\n\n- Use facts you can support\n- Ask for consent before naming or photographing people\n- Link to the related campaign`,
    featuredImage: media[image]._id, author: 'Sample Editor', tags: ['sample', toSlug(category)], featured: index === 0,
    status: 'Published', publishedAt: daysFromNow(-ago), isSample: true,
  })));

  await Gallery.insertMany(data.ALBUMS.map(([title, category, images, campaign], index) => ({
    title, slug: toSlug(title), category, description: 'Sample album of demonstration illustrations.',
    campaign: campaign ? campaigns[campaign]._id : null, event: index === 2 ? events[4]._id : null,
    mediaItems: [...images.map((name) => media[name]._id), ...(index === 0 ? [media.videoCommunity._id] : [])],
    coverImage: media[images[0]]._id, published: true, displayOrder: index, isSample: true,
  })));

  for (const [index, [title, category, file, description]] of data.DOCUMENTS.entries()) {
    const stored = await upload(file, title, { purpose: 'private-document' });
    await LibraryDocument.create({
      title, slug: toSlug(title), category, description, file: stored._id, fileType: stored.mimeType, fileSize: stored.fileSize,
      publicationDate: dayFromNow(-20 - index * 30), visibility: 'public', published: true, isSample: true,
    });
  }
  log('Events, news, gallery, team and documents created');

  const sectionMedia = { hero: { image: media.hero._id }, intro: { image: media.community._id }, volunteer: { image: media.event._id }, occasions: { image: media.food._id } };
  for (const [type, values] of Object.entries(sectionMedia)) await HomeSection.updateMany({ type, image: null }, values);

  await Setting.updateOne({ key: 'impact' }, {
    $setOnInsert: {
      key: 'impact',
      value: {
        isSample: true,
        items: [
          { label: 'People supported', source: 'manual', value: 1200, prefix: '', suffix: '+', visible: true },
          { label: 'Communities reached', source: 'manual', value: 8, prefix: '', suffix: '', visible: true },
          { label: 'Active campaigns', source: 'activeCampaigns', value: 0, prefix: '', suffix: '', visible: true },
          { label: 'Events conducted', source: 'eventsHeld', value: 0, prefix: '', suffix: '', visible: true },
        ],
      },
    },
  }, { upsert: true });
  await Setting.updateOne({ key: 'seo' }, {
    $setOnInsert: { key: 'seo', value: { titleSuffix: '', defaultDescription: data.ORGANIZATION.description, defaultImage: String(media.hero._id), indexingEnabled: false } },
  }, { upsert: true });
  // Demonstration content must not be listed by search engines.
  await Setting.updateOne({ key: 'seo' }, { $set: { 'value.indexingEnabled': false } });

  if (activity) {
    await seedActivity({ campaigns, events });
    log('Sample donations, volunteers, registrations and inquiries created');
  }
}

/** Fictional day-to-day records so dashboards and reports have something to show during review. */
async function seedActivity({ campaigns, events }) {
  const live = Object.values(campaigns).filter((c) => c.status !== 'Draft');
  const amounts = [500, 1000, 2500, 1500, 350, 5000, 750, 2000];
  const donations = Array.from({ length: 32 }, (_, i) => {
    const submittedAt = daysFromNow(-(i * 6 + 1));
    const status = i % 11 === 3 ? 'Rejected' : i < 4 ? 'Pending Verification' : 'Verified';
    return {
      donationReferenceId: `DEMO-${String(i + 1).padStart(4, '0')}`, donorName: `Sample Donor ${i + 1}`, donorEmail: `donor${i + 1}@${SAMPLE_DOMAIN}`, donorPhone: '+91 90000 00000',
      amount: amounts[i % amounts.length], campaign: live[i % live.length]._id, donationPurpose: 'General Donation', paymentMethod: i % 3 ? 'UPI' : 'Bank Transfer',
      transactionReference: `DEMOUTR${String(i + 1).padStart(6, '0')}`, transactionDate: submittedAt, submittedAt, createdAt: submittedAt, status, source: 'online',
      verifiedAt: status === 'Verified' ? new Date(submittedAt.getTime() + DAY) : undefined,
      rejectedAt: status === 'Rejected' ? new Date(submittedAt.getTime() + DAY) : undefined,
      rejectionReason: status === 'Rejected' ? 'Sample: the reference could not be matched' : '', isSample: true,
    };
  });
  const saved = await Donation.insertMany(donations);
  // Verified money always has a receipt. These are marked as samples and are never emailed.
  const organisation = await getOrganization();
  await ensureCounter(`receipt-${financialYear()}`);
  for (const donation of saved.filter((d) => d.status === 'Verified').reverse()) {
    const title = live.find((c) => c._id.equals(donation.campaign))?.title ?? '';
    const receipt = await issueReceipt(donation, { campaignTitle: title, organisation });
    await Receipt.updateOne({ _id: receipt._id }, { emailStatus: 'not-sent', generatedAt: donation.verifiedAt });
    await Donation.updateOne({ _id: donation._id }, { receipt: receipt._id });
  }

  const passwordHash = await hashPassword(randomBytes(24).toString('base64url'));
  const skills = [['Teaching', 'Community Work'], ['Photography', 'Video Editing'], ['Fundraising'], ['Content Writing', 'Social Media Management'], ['Event Management'], ['Graphic Designing'], ['Technical Development'], ['Teaching']];
  const volunteers = [];
  for (let i = 0; i < 8; i += 1) {
    const email = `volunteer${i + 1}@${SAMPLE_DOMAIN}`;
    const user = await User.create({ name: `Sample Volunteer ${i + 1}`, email, userType: 'volunteer', passwordHash });
    const profile = { fullName: user.name, email, phone: '+91 90000 00000', city: i % 2 ? 'Sample City' : 'Sample Town', skills: skills[i], availability: 'Weekends', workingArea: 'Events' };
    const approved = i < 6;
    await VolunteerApplication.create({
      ...profile, user: user._id, motivation: 'Sample motivation text for demonstration.', termsAcceptedAt: daysFromNow(-90 + i * 8), submittedAt: daysFromNow(-90 + i * 8),
      status: approved ? 'Approved' : 'Pending', approvedAt: approved ? daysFromNow(-85 + i * 8) : undefined, isSample: true,
    });
    if (approved) volunteers.push(await Volunteer.create({ ...profile, user: user._id, joinedAt: daysFromNow(-85 + i * 8), assignedCampaigns: [live[i % live.length]._id], isSample: true }));
  }

  const tasks = await VolunteerTask.insertMany([
    { title: 'Prepare sapling list', description: 'Sample task.', assignedVolunteers: [volunteers[0]._id, volunteers[1]._id], event: events[1]._id, dueDate: dayFromNow(15), status: 'Assigned' },
    { title: 'Photograph the orientation', description: 'Sample task.', assignedVolunteers: [volunteers[1]._id], event: events[2]._id, dueDate: dayFromNow(9), status: 'In Progress' },
    { title: 'Sort collected supplies', description: 'Sample task.', assignedVolunteers: [volunteers[2]._id], event: events[4]._id, dueDate: dayFromNow(-33), status: 'Completed', completedAt: daysFromNow(-34) },
  ]);
  await Attendance.insertMany(volunteers.slice(0, 5).map((v, i) => ({ volunteer: v._id, event: events[4]._id, task: i === 2 ? tasks[2]._id : null, date: new Date(`${istDay(events[4].startDate)}T00:00:00+05:30`), status: i === 3 ? 'Late' : i === 4 ? 'Absent' : 'Present' })));

  for (const [index, event] of events.entries()) {
    const past = event.endDate < new Date();
    const rows = Array.from({ length: 4 + index }, (_, i) => ({
      event: event._id, participantName: `Sample Participant ${i + 1}`, email: `participant${i + 1}@${SAMPLE_DOMAIN}`, phone: '+91 90000 00000',
      attendanceStatus: past ? (i % 4 === 3 ? 'Absent' : 'Attended') : 'Not Marked',
      feedback: past && i < 2 ? { rating: 5 - i, comment: 'Sample feedback comment.', at: new Date(), published: true } : undefined,
      registrationDate: new Date(event.startDate.getTime() - (i + 2) * DAY),
    }));
    await EventRegistration.insertMany(rows);
    await Event.updateOne({ _id: event._id }, { registeredCount: rows.length });
  }

  await Inquiry.insertMany(['Volunteering on weekends', 'Receipt question', 'Partnership idea'].map((subject, i) => ({
    name: `Sample Visitor ${i + 1}`, email: `visitor${i + 1}@${SAMPLE_DOMAIN}`, subject, message: 'This is a sample inquiry for demonstration.', status: i === 2 ? 'Responded' : 'New',
  })));
}

/**
 * Removes demonstration records. Anything real that now depends on a sample record (for example a
 * genuine donation to a sample campaign) keeps that record, and it is reported to the operator.
 */
export async function removeSample({ log = () => {} } = {}) {
  const kept = [];
  const sampleEmail = new RegExp(`@${SAMPLE_DOMAIN.replace('.', '\\.')}$`);
  const sampleDonations = await Donation.find({ isSample: true }).select('_id');
  const sampleReceipts = await Receipt.find({ donation: { $in: sampleDonations.map((d) => d._id) } }).select('pdf');
  for (const pdf of await Media.find({ _id: { $in: sampleReceipts.map((r) => r.pdf).filter(Boolean) } })) await deleteMedia(pdf);
  await Receipt.deleteMany({ _id: { $in: sampleReceipts.map((r) => r._id) } });
  // Real receipts start again at the first number when only sample ones were ever issued.
  if (!(await Receipt.exists({}))) await Counter.deleteMany({ _id: /^receipt-/ });
  await Donation.deleteMany({ isSample: true });
  await Inquiry.deleteMany({ email: sampleEmail });

  const volunteers = await Volunteer.find({ isSample: true }).select('_id user');
  const applications = await VolunteerApplication.find({ isSample: true }).select('user');
  const ids = volunteers.map((v) => v._id);
  await Attendance.deleteMany({ volunteer: { $in: ids } });
  await VolunteerTask.updateMany({}, { $pull: { assignedVolunteers: { $in: ids } } });
  await VolunteerTask.deleteMany({ assignedVolunteers: { $size: 0 } });
  await Volunteer.deleteMany({ isSample: true });
  await VolunteerApplication.deleteMany({ isSample: true });
  await User.deleteMany({ _id: { $in: [...volunteers, ...applications].map((r) => r.user) }, email: sampleEmail, userType: 'volunteer' });

  for (const event of await Event.find({ isSample: true })) {
    if (await EventRegistration.exists({ event: event._id, email: { $not: sampleEmail } })) { kept.push(`Event "${event.title}" has real registrations`); continue; }
    await EventRegistration.deleteMany({ event: event._id });
    await event.deleteOne();
  }
  await EventRegistration.deleteMany({ email: sampleEmail });

  for (const campaign of await Campaign.find({ isSample: true })) {
    if (await Donation.exists({ campaign: campaign._id })) { kept.push(`Campaign "${campaign.title}" has real donations`); continue; }
    await DonationPackage.deleteMany({ campaign: campaign._id, isSample: true });
    await campaign.deleteOne();
  }
  await DonationPackage.deleteMany({ isSample: true });
  for (const category of await CampaignCategory.find({ isSample: true })) {
    if (await Campaign.exists({ category: category._id })) kept.push(`Category "${category.name}" is in use`);
    else await category.deleteOne();
  }
  await CampaignCategory.updateMany({ image: { $in: (await Media.find({ isSample: true }).select('_id')).map((m) => m._id) } }, { image: null });
  await Promise.all([News, Gallery, TeamMember, LibraryDocument, StaffRecord, AdminRecord].map((model) => model.deleteMany({ isSample: true })));

  // Settings and homepage sections stay, but let go of sample files.
  const sampleIds = (await Media.find({ isSample: true }).select('_id')).map((m) => m._id);
  await HomeSection.updateMany({ image: { $in: sampleIds } }, { image: null });
  await HomeSection.updateMany({ video: { $in: sampleIds } }, { video: null });
  await HomeSection.updateMany({ 'items.image': { $in: sampleIds } }, { $set: { 'items.$[item].image': null } }, { arrayFilters: [{ 'item.image': { $in: sampleIds } }] });
  await Setting.deleteMany({ key: 'impact', 'value.isSample': true });
  await Setting.updateOne({ key: 'seo', 'value.defaultImage': { $in: sampleIds.map(String) } }, { $set: { 'value.defaultImage': null, 'value.indexingEnabled': true } });
  await OrganizationInfo.deleteMany({ isSample: true });
  await getOrganization();

  for (const media of await Media.find({ isSample: true })) {
    const usage = await findUsage(media._id);
    if (usage.length) kept.push(`File "${media.originalName}" is still used by ${usage.map((u) => u.label).join(', ')}`);
    else await deleteMedia(media);
  }
  log('Sample content removed');
  return kept;
}
