import { Router } from 'express';
import { z } from 'zod';
import { Event, EventRegistration, Gallery, Attendance, VolunteerTask } from '../models/index.js';
import { manageRouter } from '../controllers/crud.js';
import * as service from '../services/events.js';
import { audit } from '../services/audit.js';
import { staff, optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { limiter } from '../middleware/security.js';
import { EVENT_STATUS } from '../config/constants.js';
import { allOf, paginate, parsePaging, parseSort, searchFilter, pickFilters, dateRange } from '../utils/query.js';
import { ok, created, paged } from '../utils/respond.js';
import { badRequest, conflict, forbidden, notFound } from '../utils/ApiError.js';
import { checkLink } from '../utils/crypto.js';
import { bool, date, email, int, idList, idParam, link, objectId, optionalId, optionalDate, optionalText, phone, text } from '../validators/common.js';

const CARD = 'title slug category shortDescription coverImage startDate endDate location status capacity registeredCount registrationEnabled registrationDeadline published featured isSample';
export const eventCard = (e) => {
  const reason = service.closedReason(e);
  return { ...e.toJSON(), registrationOpen: !reason, closedReason: reason, seatsLeft: e.capacity ? Math.max(0, e.capacity - e.registeredCount) : null };
};

export const eventRoutes = Router();

eventRoutes.get('/', async (req, res) => {
  const now = new Date();
  const past = req.query.when === 'past';
  const filter = allOf(
    { published: true }, past ? { endDate: { $lt: now } } : { endDate: { $gte: now } },
    pickFilters(req.query, { category: 'string' }), searchFilter(req.query.search, ['title', 'location', 'shortDescription']),
  );
  const result = await paginate(Event, filter, parsePaging(req.query, { defaultLimit: 9 }), { sort: past ? '-startDate' : 'startDate', select: CARD, populate: 'coverImage' });
  return paged(res, { ...result, items: result.items.map(eventCard) });
});

eventRoutes.get('/calendar', async (req, res) => {
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(req.query.month) ? req.query.month : new Date().toISOString().slice(0, 7);
  const start = new Date(`${month}-01T00:00:00+05:30`);
  const [y, m] = month.split('-').map(Number);
  const end = new Date(`${m === 12 ? y + 1 : y}-${String((m % 12) + 1).padStart(2, '0')}-01T00:00:00+05:30`);
  const rows = await Event.find({ published: true, startDate: { $lt: end }, endDate: { $gte: start } }).sort('startDate').select('title slug startDate endDate status location').limit(300);
  return ok(res, { month, events: rows });
});

async function feedbackRow(id, token) {
  if (!checkLink('feedback', id, token)) throw forbidden('This feedback link is invalid or has expired');
  const row = await EventRegistration.findById(id).populate({ path: 'event', select: 'title slug startDate' });
  if (!row?.event) throw notFound('Registration');
  return row;
}
const feedbackParams = z.object({ id: objectId });
eventRoutes.get('/feedback/:id', validate({ params: feedbackParams }), async (req, res) => {
  const row = await feedbackRow(req.params.id, req.query.token);
  return ok(res, { event: row.event, participantName: row.participantName, submitted: Boolean(row.feedback?.rating), open: row.event.startDate <= new Date() && row.registrationStatus === 'Confirmed' });
});
eventRoutes.post('/feedback/:id', limiter({ limit: 20 }), validate({ params: feedbackParams, body: z.strictObject({ token: text(200), rating: int(1, 5), comment: optionalText(2000) }) }), async (req, res) => {
  const row = await feedbackRow(req.params.id, req.body.token);
  if (row.registrationStatus !== 'Confirmed' || row.event.startDate > new Date()) throw conflict('Feedback opens once the event has started');
  if (row.feedback?.rating) throw conflict('Feedback was already submitted. Thank you.');
  row.feedback = { rating: req.body.rating, comment: req.body.comment, at: new Date(), published: false };
  await row.save();
  return ok(res, {}, 'Thank you for your feedback');
});

const eventSchema = z.strictObject({
  title: text(180, 3), slug: optionalText(100), category: optionalText(80), shortDescription: optionalText(500), description: optionalText(30000),
  coverImage: optionalId, gallery: idList(100).optional(), startDate: date, endDate: date, location: text(250), address: optionalText(500),
  mapLocation: link.optional(), campaign: optionalId, capacity: int(0, 100000).optional(), registrationEnabled: bool.optional(),
  registrationDeadline: optionalDate, status: z.enum(EVENT_STATUS).optional(), cancellationReason: optionalText(600), published: bool.optional(), featured: bool.optional(),
  speakers: z.array(z.strictObject({ name: text(120), title: optionalText(150), bio: optionalText(1000), photo: optionalId })).max(20).optional(),
  seoTitle: optionalText(180), seoDescription: optionalText(320),
});
const manage = Router();
eventRoutes.use('/manage', manage);
manage.post('/:id/request-feedback', ...staff('events.manage'), validate({ params: idParam }), async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) throw notFound('Event');
  if (event.startDate > new Date()) throw badRequest('Feedback can be requested once the event has started');
  const count = await service.notifyRegistrants(event, 'event-feedback');
  await audit(req, 'request-feedback', 'event', event._id, { metadata: { count } });
  return ok(res, { count }, `Feedback requests processed for ${count} participant(s)`);
});
manage.get('/:id/feedback-links', ...staff('registrations.manage'), validate({ params: idParam }), async (req, res) => {
  const rows = await EventRegistration.find({ event: req.params.id, registrationStatus: 'Confirmed' }).limit(500).select('participantName email');
  return ok(res, rows.map((r) => ({ _id: r._id, participantName: r.participantName, url: service.feedbackUrl(r._id) })));
});
manage.use(manageRouter({
  model: Event, name: 'event', view: ['events.view'], manage: ['events.manage'], searchFields: ['title', 'location'],
  filters: { published: 'bool', status: 'string', category: 'string' }, sortable: ['startDate', 'createdAt', 'title'], defaultSort: '-startDate', dateField: 'startDate',
  slugFrom: 'title', populate: ['coverImage', 'gallery', 'speakers.photo'], listPopulate: 'coverImage',
  media: { 'image|video': ['gallery'], image: ['coverImage', 'speakers.photo'] }, schema: eventSchema,
  check: (_req, data, existing) => {
    const v = (k) => (data[k] === undefined ? existing?.[k] : data[k]);
    if (new Date(v('endDate')) <= new Date(v('startDate'))) throw badRequest('The event must end after it starts', [{ field: 'endDate', message: 'Must be after the start' }]);
    if (v('registrationDeadline') && new Date(v('registrationDeadline')) > new Date(v('endDate'))) throw badRequest('The deadline is after the event ends', [{ field: 'registrationDeadline', message: 'Choose an earlier time' }]);
    if (v('capacity') > 0 && existing && v('capacity') < existing.registeredCount) throw badRequest(`${existing.registeredCount} people are already registered`, [{ field: 'capacity', message: 'Cannot be lower than registrations' }]);
    if (v('status') === 'Cancelled' && !v('cancellationReason')) throw badRequest('Give a reason for cancelling', [{ field: 'cancellationReason', message: 'Required' }]);
  },
  after: async (event, { action, previous }) => {
    if (action !== 'update' || !previous.published) return;
    if (event.status === 'Cancelled' && previous.status !== 'Cancelled') await service.notifyRegistrants(event, 'event-cancelled', { reason: event.cancellationReason });
    else if (event.status === 'Scheduled' && (+previous.startDate !== +event.startDate || +previous.endDate !== +event.endDate || previous.location !== event.location || previous.address !== event.address)) await service.notifyRegistrants(event, 'event-updated');
  },
  beforeDelete: async (event) => {
    if ((await EventRegistration.exists({ event: event._id })) || (await Attendance.exists({ event: event._id }))) throw conflict('This event has registrations or attendance records. Cancel or unpublish it instead.');
    await Promise.all([VolunteerTask.updateMany({ event: event._id }, { event: null }), Gallery.updateMany({ event: event._id }, { event: null })]);
  },
}));

eventRoutes.get('/:slug', async (req, res) => {
  const event = await Event.findOne({ slug: req.params.slug, published: true }).select('-createdBy -updatedBy').populate(['coverImage', 'gallery', 'speakers.photo', { path: 'campaign', select: 'title slug' }]);
  if (!event) throw notFound('Event');
  const [feedback, albums] = await Promise.all([
    EventRegistration.find({ event: event._id, 'feedback.published': true }).sort('-feedback.at').limit(30).select('participantName feedback'),
    Gallery.find({ event: event._id, published: true }).select('title slug coverImage').populate('coverImage'),
  ]);
  return ok(res, { event: eventCard(event), albums, feedback: feedback.map((f) => ({ name: f.participantName.split(' ')[0], rating: f.feedback.rating, comment: f.feedback.comment })) });
});
eventRoutes.post('/:slug/register', limiter({ windowMinutes: 60, limit: 30 }), optionalAuth, validate({
  body: z.strictObject({ participantName: text(120, 2), email, phone, consent: z.literal(true, { error: 'Please accept the privacy notice' }), website: z.string().max(0).optional() }),
}), async (req, res) => {
  const { consent: _c, website: _w, ...input } = req.body;
  const { registration, emailStatus } = await service.registerForEvent(req.params.slug, input, req.user);
  return created(res, { id: registration._id, emailStatus }, 'You are registered');
});

/* ---------- registrations ---------- */
export const registrationFilter = (q) => allOf(
  pickFilters(q, { event: 'id', registrationStatus: 'string', attendanceStatus: 'string' }),
  searchFilter(q.search, ['participantName', 'email', 'phone']), dateRange(q, 'registrationDate'),
  q.hasFeedback === 'true' || q.hasFeedback === 'false' ? { 'feedback.rating': { $exists: q.hasFeedback === 'true' } } : {},
);
const changes = z.strictObject({
  registrationStatus: z.enum(['Confirmed', 'Cancelled']).optional(), attendanceStatus: z.enum(['Not Marked', 'Attended', 'Absent']).optional(), feedbackPublished: bool.optional(),
});
export const registrationRoutes = Router();
const regManage = Router();
registrationRoutes.use('/manage', regManage);
regManage.get('/', ...staff('registrations.view'), async (req, res) =>
  paged(res, await paginate(EventRegistration, registrationFilter(req.query), parsePaging(req.query), { sort: parseSort(req.query.sort, ['registrationDate', 'participantName'], '-registrationDate'), populate: { path: 'event', select: 'title startDate' } })));
regManage.get('/:id', ...staff('registrations.view'), validate({ params: idParam }), async (req, res) => {
  const row = await EventRegistration.findById(req.params.id).populate({ path: 'event', select: 'title startDate' });
  if (!row) throw notFound('Registration');
  return ok(res, row);
});
regManage.patch('/:id', ...staff('registrations.manage'), validate({ params: idParam, body: changes }), async (req, res) => {
  const row = await service.updateRegistration(req.params.id, req.body);
  await audit(req, 'update', 'event-registration', row._id, { after: req.body });
  return ok(res, row, 'Registration updated');
});
regManage.post('/attendance', ...staff('registrations.manage'), validate({ body: z.strictObject({ ids: idList(1000), attendanceStatus: z.enum(['Not Marked', 'Attended', 'Absent']) }) }), async (req, res) => {
  const result = await EventRegistration.updateMany({ _id: { $in: req.body.ids }, registrationStatus: 'Confirmed' }, { attendanceStatus: req.body.attendanceStatus });
  await audit(req, 'mark-attendance', 'event-registration', null, { metadata: req.body });
  return ok(res, { count: result.modifiedCount }, 'Attendance saved');
});
