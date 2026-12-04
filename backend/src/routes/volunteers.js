import { Router } from 'express';
import { z } from 'zod';
import { Volunteer, VolunteerApplication, VolunteerTask, Attendance, Event, EventRegistration, News } from '../models/index.js';
import { manageRouter } from '../controllers/crud.js';
import * as service from '../services/volunteers.js';
import { withUploads, removeIfUnused, createMedia, deleteMedia } from '../services/media.js';
import { sendEmail, siteUrl } from '../services/email.js';
import { audit } from '../services/audit.js';
import { authenticate, optionalAuth, staff } from '../middleware/auth.js';
import { validate, parse } from '../middleware/validate.js';
import { namedFiles, singleFile } from '../middleware/upload.js';
import { limiter, rejectUnsafeInput } from '../middleware/security.js';
import { APPLICATION_STATUS, TASK_STATUS, ATTENDANCE_STATUS } from '../config/constants.js';
import { allOf, paginate, parsePaging, parseSort, searchFilter, pickFilters, dateRange, escapeRegex } from '../utils/query.js';
import { ok, created, paged } from '../utils/respond.js';
import { badRequest, conflict, forbidden, notFound } from '../utils/ApiError.js';
import { longDate } from '../templates/emails.js';
import { email, idList, idParam, jsonField, objectId, optionalId, optionalDate, optionalText, optionalPhone, password, phone, text } from '../validators/common.js';

const tags = jsonField(z.array(text(80)).max(30));
const dob = z.preprocess((v) => (v === '' ? null : v), z.union([z.null(), z.coerce.date().min(new Date('1900-01-01')).refine((d) => d.getTime() <= Date.now() + 86400000, 'Cannot be in the future')]).optional());
const profile = {
  fullName: text(120, 2), phone, dateOfBirth: dob, address: optionalText(500), city: text(100, 2), education: optionalText(300),
  skills: tags.optional(), interests: tags.optional(), workingArea: optionalText(150), availability: optionalText(150), experience: optionalText(3000),
  emergencyContact: jsonField(z.strictObject({ name: optionalText(120), phone: optionalPhone })).optional(),
};
export const applicationSchema = z.strictObject({
  ...profile, email, motivation: text(3000, 20), password: z.union([z.literal(''), password]).optional(),
  terms: z.preprocess((v) => v === true || v === 'true', z.literal(true, { error: 'Please accept the terms and privacy policy' })),
  website: z.string().max(0, 'Submission rejected').optional(),
});
/* ---------- applications ---------- */
export const applicationRoutes = Router();

applicationRoutes.post('/', limiter({ windowMinutes: 60, limit: 10 }), optionalAuth, namedFiles('resume', 'photo'), rejectUnsafeInput, async (req, res) => {
  const input = parse(applicationSchema, req.body);
  if (!(input.skills?.length)) throw badRequest('Choose at least one skill', [{ field: 'skills', message: 'Choose at least one' }]);
  const { application, isNew } = await service.submitApplication(input, { files: req.files, user: req.user });
  return created(res, { id: application._id, status: application.status, accountCreated: isNew }, 'Application submitted');
});

const own = (a) => ({ _id: a._id, status: a.status, submittedAt: a.submittedAt, approvedAt: a.approvedAt, rejectionReason: a.rejectionReason, history: a.history.map((h) => ({ status: h.status, at: h.at, note: h.status === 'Information requested' || h.status === 'Applicant reply' || h.status === 'Rejected' ? h.note : '' })) });

applicationRoutes.get('/mine', authenticate, async (req, res) => {
  const rows = await VolunteerApplication.find({ user: req.user._id }).sort('-submittedAt');
  return ok(res, rows.map(own));
});
applicationRoutes.post('/mine/reply', authenticate, limiter({ limit: 10 }), validate({ body: z.strictObject({ message: text(1000, 5) }) }), async (req, res) => {
  const row = await VolunteerApplication.findOne({ user: req.user._id, status: 'Under Review' }).sort('-submittedAt');
  if (!row) throw conflict('There is no application awaiting information');
  row.history.push({ status: 'Applicant reply', by: req.user._id, note: req.body.message });
  await row.save();
  return ok(res, own(row), 'Your reply was added');
});

const appManage = Router();
applicationRoutes.use('/manage', appManage);
export const applicationFilter = (q) => allOf(
  pickFilters(q, { status: 'string' }), searchFilter(q.search, ['fullName', 'email', 'phone', 'city']), dateRange(q, 'submittedAt'),
  q.skill ? { skills: String(q.skill) } : {},
);
appManage.get('/', ...staff('applications.view'), async (req, res) =>
  paged(res, await paginate(VolunteerApplication, applicationFilter(req.query), parsePaging(req.query), { sort: parseSort(req.query.sort, ['submittedAt', 'fullName', 'status'], '-submittedAt') })));
appManage.get('/:id', ...staff('applications.view'), validate({ params: idParam }), async (req, res) => {
  const row = await VolunteerApplication.findById(req.params.id).populate(['resume', 'profileImage', { path: 'reviewedBy', select: 'name' }, { path: 'reviewNotes.by', select: 'name' }, { path: 'history.by', select: 'name' }, { path: 'user', select: 'isEmailVerified status' }]);
  if (!row) throw notFound('Application');
  const previous = await VolunteerApplication.find({ user: row.user?._id, _id: { $ne: row._id } }).select('status submittedAt rejectionReason');
  return ok(res, { application: row, previous });
});
appManage.post('/:id/status', ...staff('applications.review'), validate({ params: idParam, body: z.strictObject({ status: z.enum(APPLICATION_STATUS.slice(1)), reason: optionalText(1000), note: optionalText(2000) }) }), async (req, res) => {
  const result = await service.changeApplicationStatus(req.params.id, { ...req.body, user: req.user });
  await audit(req, 'status-change', 'volunteer-application', req.params.id, { after: { status: req.body.status, reason: req.body.reason } });
  return ok(res, result, `Application marked ${req.body.status}`);
});
appManage.post('/:id/notes', ...staff('applications.review'), validate({ params: idParam, body: z.strictObject({ note: text(2000) }) }), async (req, res) => {
  const row = await VolunteerApplication.findByIdAndUpdate(req.params.id, { $push: { reviewNotes: { note: req.body.note, by: req.user._id } } });
  if (!row) throw notFound('Application');
  await audit(req, 'note', 'volunteer-application', row._id);
  return ok(res, {}, 'Note added');
});
appManage.post('/:id/request-info', ...staff('applications.review'), validate({ params: idParam, body: z.strictObject({ message: text(1000, 5) }) }), async (req, res) => {
  const row = await VolunteerApplication.findById(req.params.id);
  if (!row) throw notFound('Application');
  if (!['Pending', 'Under Review'].includes(row.status)) throw conflict('This application is already decided');
  row.status = 'Under Review';
  row.reviewedBy = req.user._id;
  row.history.push({ status: 'Information requested', by: req.user._id, note: req.body.message });
  await row.save();
  const result = await sendEmail('application-info', row.email, { name: row.fullName, message: req.body.message, url: siteUrl('/volunteer/login') });
  await audit(req, 'request-information', 'volunteer-application', row._id);
  return ok(res, { emailStatus: result.status }, 'Request recorded');
});

/* ---------- volunteer self-service ---------- */
export const volunteerRoutes = Router();

async function activeVolunteer(req, _res, next) {
  if (req.user.userType !== 'volunteer') throw forbidden('This area is for volunteers');
  req.volunteer = await Volunteer.findOne({ user: req.user._id, status: 'Active' });
  if (!req.volunteer) throw forbidden('Your volunteer dashboard opens once your application is approved and active', 'NOT_APPROVED');
  next();
}
const mine = [authenticate, activeVolunteer];

volunteerRoutes.get('/me', authenticate, async (req, res) => {
  if (req.user.userType !== 'volunteer') throw forbidden('This area is for volunteers');
  const [volunteer, application] = await Promise.all([
    Volunteer.findOne({ user: req.user._id }).populate(['profileImage', 'resume', 'certificates.file', { path: 'assignedCampaigns', select: 'title slug status shortDescription' }]),
    VolunteerApplication.findOne({ user: req.user._id }).sort('-submittedAt'),
  ]);
  const base = { application: application ? own(application) : null, emailVerified: req.user.isEmailVerified };
  if (!volunteer || volunteer.status !== 'Active') return ok(res, { ...base, approved: false, inactive: Boolean(volunteer) });
  const [tasks, attendance, events, registrations, announcements] = await Promise.all([
    VolunteerTask.find({ assignedVolunteers: volunteer._id }).sort('-createdAt').limit(200).populate([{ path: 'campaign', select: 'title slug' }, { path: 'event', select: 'title slug' }, 'submissions.proof']),
    Attendance.find({ volunteer: volunteer._id }).sort('-date').limit(300).populate([{ path: 'event', select: 'title' }, { path: 'task', select: 'title' }]),
    Event.find({ published: true, status: 'Scheduled', endDate: { $gte: new Date() } }).sort('startDate').limit(8).select('title slug startDate location'),
    EventRegistration.find({ $or: [{ volunteer: volunteer._id }, ...(req.user.isEmailVerified ? [{ email: req.user.email }] : [])] }).sort('-registrationDate').limit(100).populate({ path: 'event', select: 'title slug startDate' }),
    News.find({ status: 'Published', publishedAt: { $lte: new Date() }, category: 'Announcements' }).sort('-publishedAt').limit(5).select('title slug excerpt publishedAt'),
  ]);
  // A volunteer sees only their own submissions on shared tasks, and no internal fields.
  const ownTasks = tasks.map((t) => {
    const out = t.toJSON();
    delete out.assignedVolunteers; delete out.history; delete out.createdBy;
    out.submissions = out.submissions.filter((s) => String(s.volunteer) === String(volunteer._id));
    return out;
  });
  const history = [
    ...ownTasks.filter((t) => t.status === 'Completed').map((t) => ({ type: 'Task completed', title: t.title, date: t.completedAt })),
    ...attendance.filter((a) => ['Present', 'Late'].includes(a.status)).map((a) => ({ type: 'Attended', title: a.event?.title ?? a.task?.title ?? 'Volunteer activity', date: a.date })),
    ...registrations.filter((r) => r.attendanceStatus === 'Attended' && r.event).map((r) => ({ type: 'Event participation', title: r.event.title, date: r.event.startDate })),
  ].sort((a, b) => new Date(b.date) - new Date(a.date));
  return ok(res, { ...base, approved: true, volunteer, tasks: ownTasks, attendance, upcomingEvents: events, registrations, announcements, history });
});

volunteerRoutes.patch('/me', ...mine, validate({ body: z.strictObject(Object.fromEntries(Object.entries(profile).map(([k, s]) => [k, s.optional()]))) }), async (req, res) => {
  req.volunteer.set(req.body);
  await req.volunteer.save();
  if (req.body.fullName || req.body.phone !== undefined) {
    req.user.name = req.volunteer.fullName;
    req.user.phone = req.volunteer.phone;
    await req.user.save();
  }
  return ok(res, req.volunteer, 'Profile updated');
});
for (const [path, field, purpose] of [['photo', 'profileImage', 'profile-photo'], ['resume', 'resume', 'resume']]) {
  volunteerRoutes.post(`/me/${path}`, ...mine, limiter({ limit: 20 }), singleFile('file'), async (req, res) => {
    const media = await createMedia(req.file, { purpose, uploadedBy: req.user._id });
    const previous = req.volunteer[field];
    req.volunteer[field] = media._id;
    await req.volunteer.save().catch(async (e) => { await deleteMedia(media); throw e; });
    await removeIfUnused(previous);
    return ok(res, media, 'File updated');
  });
}

async function ownTask(req) {
  const task = await VolunteerTask.findOne({ _id: req.params.id, assignedVolunteers: req.volunteer._id });
  if (!task) throw notFound('Task');
  return task;
}
volunteerRoutes.post('/me/tasks/:id/start', ...mine, validate({ params: idParam }), async (req, res) => {
  const task = await ownTask(req);
  if (task.status !== 'Assigned') throw conflict(`This task is ${task.status.toLowerCase()}`);
  task.status = 'In Progress';
  task.history.push({ status: task.status, by: req.user._id });
  await task.save();
  return ok(res, {}, 'Task started');
});
volunteerRoutes.post('/me/tasks/:id/submit', ...mine, validate({ params: idParam }), singleFile('proof'), rejectUnsafeInput, async (req, res) => {
  const { notes } = parse(z.strictObject({ notes: text(3000, 5) }), req.body);
  const task = await ownTask(req);
  if (['Completed', 'Cancelled'].includes(task.status)) throw conflict(`This task is ${task.status.toLowerCase()}`);
  await withUploads([{ file: req.file, purpose: 'task-proof', uploadedBy: req.user._id }], async ([proof]) => {
    task.submissions.push({ volunteer: req.volunteer._id, notes, proof: proof?._id });
    task.status = 'Submitted';
    task.history.push({ status: task.status, by: req.user._id });
    await task.save();
  });
  return ok(res, {}, 'Submitted for review');
});

/* ---------- volunteer management ---------- */
const volunteerSchema = z.strictObject({
  ...profile, status: z.enum(['Active', 'Inactive']).optional(), assignedCampaigns: idList(100).optional(),
}).partial();
export const volunteerFilter = (q) => allOf(
  pickFilters(q, { status: 'string' }), searchFilter(q.search, ['fullName', 'email', 'phone', 'city']), dateRange(q, 'joinedAt'),
  q.skill ? { skills: String(q.skill) } : {}, q.campaign && /^[a-f0-9]{24}$/i.test(q.campaign) ? { assignedCampaigns: q.campaign } : {},
  q.availability ? { availability: new RegExp(escapeRegex(String(q.availability)), 'i') } : {},
);
const volunteerManage = Router();
volunteerRoutes.use('/manage', volunteerManage);
volunteerManage.get('/', ...staff('volunteers.view'), async (req, res) =>
  paged(res, await paginate(Volunteer, volunteerFilter(req.query), parsePaging(req.query), { sort: parseSort(req.query.sort, ['fullName', 'joinedAt', 'city'], '-joinedAt') })));
volunteerManage.get('/options', ...staff('tasks.manage', 'attendance.manage', 'volunteers.view'), async (_req, res) =>
  ok(res, await Volunteer.find({ status: 'Active' }).select('fullName').sort('fullName').limit(2000)));
volunteerManage.get('/:id', ...staff('volunteers.view'), validate({ params: idParam }), async (req, res) => {
  const volunteer = await Volunteer.findById(req.params.id).populate(['profileImage', 'resume', 'certificates.file', { path: 'assignedCampaigns', select: 'title' }]);
  if (!volunteer) throw notFound('Volunteer');
  const [tasks, attendance, registrations] = await Promise.all([
    VolunteerTask.find({ assignedVolunteers: volunteer._id }).sort('-createdAt').limit(100).select('title status dueDate completedAt'),
    Attendance.find({ volunteer: volunteer._id }).sort('-date').limit(200).populate([{ path: 'event', select: 'title' }, { path: 'task', select: 'title' }]),
    EventRegistration.find({ $or: [{ volunteer: volunteer._id }, { email: volunteer.email }] }).sort('-registrationDate').limit(100).populate({ path: 'event', select: 'title startDate' }),
  ]);
  return ok(res, { volunteer, tasks, attendance, registrations });
});
volunteerManage.patch('/:id', ...staff('volunteers.manage'), validate({ params: idParam, body: volunteerSchema }), async (req, res) => {
  const volunteer = await Volunteer.findById(req.params.id);
  if (!volunteer) throw notFound('Volunteer');
  const before = Object.fromEntries(Object.keys(req.body).map((k) => [k, volunteer.toObject()[k]]));
  volunteer.set(req.body);
  await volunteer.save();
  await audit(req, 'update', 'volunteer', volunteer._id, { before, after: req.body });
  return ok(res, volunteer, 'Volunteer updated');
});
volunteerManage.post('/:id/certificates', ...staff('volunteers.manage'), validate({ params: idParam }), singleFile('file'), rejectUnsafeInput, async (req, res) => {
  const { title } = parse(z.strictObject({ title: text(180) }), req.body);
  const volunteer = await Volunteer.findById(req.params.id);
  if (!volunteer) throw notFound('Volunteer');
  await withUploads([{ file: req.file ?? { buffer: null }, purpose: 'certificate', uploadedBy: req.user._id }], async ([file]) => {
    volunteer.certificates.push({ title, file: file._id });
    await volunteer.save();
  });
  await audit(req, 'add-certificate', 'volunteer', volunteer._id, { metadata: { title } });
  return created(res, {}, 'Certificate added');
});
volunteerManage.delete('/:id/certificates/:certificateId', ...staff('volunteers.manage'), validate({ params: z.object({ id: objectId, certificateId: objectId }) }), async (req, res) => {
  const volunteer = await Volunteer.findById(req.params.id);
  const certificate = volunteer?.certificates.id(req.params.certificateId);
  if (!certificate) throw notFound('Certificate');
  const { file } = certificate;
  certificate.deleteOne();
  await volunteer.save();
  await removeIfUnused(file);
  await audit(req, 'remove-certificate', 'volunteer', volunteer._id);
  return ok(res, {}, 'Certificate removed');
});

/* ---------- tasks ---------- */
const taskSchema = z.strictObject({
  title: text(180, 3), description: optionalText(5000), assignedVolunteers: idList(300).refine((v) => v.length > 0, 'Assign at least one volunteer'),
  campaign: optionalId, event: optionalId, startDate: optionalDate, dueDate: optionalDate, location: optionalText(250),
  status: z.enum(TASK_STATUS).optional(), reviewNotes: optionalText(2000),
});
async function tellVolunteers(task, ids, template) {
  const people = await Volunteer.find({ _id: { $in: ids } }).select('fullName email');
  await Promise.all(people.map((v) => sendEmail(template, v.email, { name: v.fullName, title: task.title, status: task.status, due: task.dueDate ? longDate(task.dueDate) : '', url: siteUrl('/volunteer/dashboard') })));
}
export const taskRoutes = Router();
taskRoutes.use('/manage', manageRouter({
  model: VolunteerTask, name: 'volunteer-task', view: ['tasks.view'], manage: ['tasks.manage'], searchFields: ['title', 'location'],
  filters: { status: 'string', campaign: 'id', event: 'id', assignedVolunteers: 'id' }, sortable: ['dueDate', 'createdAt', 'title'], dateField: 'dueDate',
  populate: [{ path: 'assignedVolunteers', select: 'fullName' }, { path: 'campaign', select: 'title' }, { path: 'event', select: 'title' }, 'submissions.proof', { path: 'submissions.volunteer', select: 'fullName' }, { path: 'history.by', select: 'name' }],
  listPopulate: [{ path: 'assignedVolunteers', select: 'fullName' }, { path: 'campaign', select: 'title' }, { path: 'event', select: 'title' }],
  schema: taskSchema,
  check: async (_req, data, existing) => {
    const start = data.startDate === undefined ? existing?.startDate : data.startDate;
    const due = data.dueDate === undefined ? existing?.dueDate : data.dueDate;
    if (start && due && new Date(due) < new Date(start)) throw badRequest('The due date is before the start date', [{ field: 'dueDate', message: 'Must be after the start' }]);
    if (data.assignedVolunteers) {
      const added = data.assignedVolunteers.filter((id) => !existing?.assignedVolunteers.some((v) => String(v) === id));
      if (added.length && (await Volunteer.countDocuments({ _id: { $in: added }, status: 'Active' })) !== added.length) throw badRequest('Only active volunteers can be assigned');
    }
  },
  prepare: (data, { req, existing }) => {
    if (!existing) return { ...data, history: [{ status: data.status ?? 'Assigned', by: req.user._id }] };
    if (data.status && data.status !== existing.status) {
      return { ...data, completedAt: data.status === 'Completed' ? new Date() : null, history: [...existing.history, { status: data.status, by: req.user._id, note: data.reviewNotes }] };
    }
    return data;
  },
  after: async (task, { action, previous }) => {
    if (action === 'create') return tellVolunteers(task, task.assignedVolunteers, 'task-assigned');
    if (action !== 'update') return null;
    const before = new Set(previous.assignedVolunteers.map(String));
    const added = task.assignedVolunteers.filter((v) => !before.has(String(v)));
    const kept = task.assignedVolunteers.filter((v) => before.has(String(v)));
    const changed = previous.status !== task.status || String(previous.dueDate) !== String(task.dueDate) || previous.description !== task.description;
    await tellVolunteers(task, added, 'task-assigned');
    return changed ? tellVolunteers(task, kept, 'task-updated') : null;
  },
  beforeDelete: (task) => { if (task.submissions.length) throw conflict('This task has submitted work. Cancel it instead so the history is kept.'); },
}));

/* ---------- attendance ---------- */
const day = z.coerce.date({ error: 'Enter a date' }).transform((d) => new Date(`${new Date(d.getTime() + 19800000).toISOString().slice(0, 10)}T00:00:00+05:30`));
const attendanceShape = {
  volunteer: objectId, event: optionalId, task: optionalId, date: day, checkInTime: optionalDate, checkOutTime: optionalDate,
  status: z.enum(ATTENDANCE_STATUS), notes: optionalText(1000),
};
const checkTimes = (data, existing) => {
  const a = data.checkInTime === undefined ? existing?.checkInTime : data.checkInTime;
  const b = data.checkOutTime === undefined ? existing?.checkOutTime : data.checkOutTime;
  if (a && b && new Date(b) < new Date(a)) throw badRequest('Check-out is before check-in', [{ field: 'checkOutTime', message: 'Must be after check-in' }]);
};
export const attendanceFilter = (q) => allOf(pickFilters(q, { volunteer: 'id', event: 'id', task: 'id', status: 'string' }), dateRange(q, 'date'));
export const attendanceRoutes = Router();
const attendanceManage = Router();
attendanceRoutes.use('/manage', attendanceManage);
attendanceManage.post('/bulk', ...staff('attendance.manage'), validate({
  body: z.strictObject({ event: optionalId, task: optionalId, date: day, entries: z.array(z.strictObject({ volunteer: objectId, status: z.enum(ATTENDANCE_STATUS), notes: optionalText(1000) })).min(1).max(500) }),
}), async (req, res) => {
  const { entries, date, event = null, task = null } = req.body;
  await Attendance.bulkWrite(entries.map((e) => ({
    updateOne: { filter: { volunteer: e.volunteer, date, event, task }, update: { $set: { status: e.status, notes: e.notes ?? '', markedBy: req.user._id } }, upsert: true },
  })));
  await audit(req, 'mark-bulk', 'attendance', event ?? task, { metadata: { date, entries } });
  return ok(res, { count: entries.length }, 'Attendance saved');
});
attendanceManage.use(manageRouter({
  model: Attendance, name: 'attendance', view: ['attendance.view'], manage: ['attendance.manage'],
  filters: { volunteer: 'id', event: 'id', task: 'id', status: 'string' }, dateField: 'date', defaultSort: '-date', sortable: ['date', 'status'],
  populate: [{ path: 'volunteer', select: 'fullName' }, { path: 'event', select: 'title' }, { path: 'task', select: 'title' }, { path: 'markedBy', select: 'name' }],
  schema: z.strictObject(attendanceShape),
  prepare: (data, { req }) => ({ ...data, markedBy: req.user._id }),
  check: (_req, data, existing) => checkTimes(data, existing),
}));
