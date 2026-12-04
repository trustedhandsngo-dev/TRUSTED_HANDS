import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { EmailLog, Media, User, Volunteer, VolunteerApplication, VolunteerTask } from '../src/models/index.js';
import { PASSWORD, api, createAccount, jpg, pdf, png, signIn, staffSession, startDatabase, stopDatabase, unique, v1 } from './helpers.js';

let coordinator;
beforeAll(async () => {
  await startDatabase();
  coordinator = await staffSession('volunteer-coordinator');
});
afterAll(stopDatabase);

const fields = (email, extra = {}) => ({
  fullName: 'Ravi Kumar', email, phone: '+91 98765 43210', city: 'Pune', skills: JSON.stringify(['Teaching']), interests: JSON.stringify(['Education']),
  emergencyContact: JSON.stringify({ name: 'Asha', phone: '+91 91234 56780' }), motivation: 'I want to help children with their studies every weekend.', password: PASSWORD, terms: 'true', ...extra,
});
async function apply(email, extra = {}, files = true) {
  const req = api().post(v1('/volunteer-applications'));
  for (const [k, value] of Object.entries(fields(email, extra))) req.field(k, value);
  if (files) req.attach('resume', pdf(), 'cv.pdf').attach('photo', await jpg(), 'me.jpg');
  return req;
}
const decide = (id, status, extra = {}) => coordinator.post(`/volunteer-applications/manage/${id}/status`).send({ status, ...extra });

async function approvedVolunteer() {
  const email = `v-${unique()}@example.org`;
  const res = await apply(email, {}, false);
  expect(res.status, res.body.message).toBe(201);
  await decide(res.body.data.id, 'Approved').expect(200);
  const user = await User.findOne({ email });
  return { session: await signIn(user), volunteer: await Volunteer.findOne({ user: user._id }), email };
}

describe('applications', () => {
  it('creates a pending application with private files and no dashboard access', async () => {
    const email = 'applicant@example.org';
    const res = await apply(email);
    expect(res.status, res.body.message).toBe(201);
    expect(res.body.data).toMatchObject({ status: 'Pending', accountCreated: true });
    const row = await VolunteerApplication.findById(res.body.data.id);
    expect((await Media.findById(row.resume)).visibility).toBe('private');
    expect(await Volunteer.countDocuments({ user: row.user })).toBe(0);

    const session = await signIn(await User.findOne({ email }));
    const me = await session.get('/volunteers/me').expect(200);
    expect(me.body.data.approved).toBe(false);
    expect(me.body.data).not.toHaveProperty('tasks');
    expect(me.body.data.application).not.toHaveProperty('reviewNotes');
    const blocked = await session.patch('/volunteers/me').send({ city: 'Delhi' }).expect(403);
    expect(blocked.body.code).toBe('NOT_APPROVED');
    await session.get(`/media/${row.resume}/content`).expect(200);
    const stranger = await signIn(await createAccount());
    await stranger.get(`/media/${row.resume}/content`).expect(403);
    await api().get(v1(`/media/${row.resume}/content`)).expect(403);
    await coordinator.get(`/media/${row.resume}/content`).expect(200);
  });

  it('validates input and leaves nothing behind on failure', async () => {
    expect((await apply('a1@example.org', { skills: '[]' }, false)).status).toBe(400);
    expect((await apply('a2@example.org', { password: 'weak' }, false)).status).toBe(400);
    expect((await apply('a3@example.org', { terms: 'false' }, false)).status).toBe(400);
    expect((await apply('a4@example.org', { status: 'Approved' }, false)).status).toBe(400);
    const bad = api().post(v1('/volunteer-applications'));
    for (const [k, value] of Object.entries(fields('a5@example.org'))) bad.field(k, value);
    await bad.attach('resume', Buffer.from('plain text'), 'cv.pdf').expect(400);
    expect(await User.countDocuments({ email: /^a\d@example\.org$/ })).toBe(0);
  });

  it('does not take over an existing account', async () => {
    await createAccount({ email: 'taken@example.org' });
    expect((await apply('taken@example.org', {}, false)).status).toBe(409);
  });

  it('moves through review with reasons, requests for information and emails', async () => {
    const email = 'review@example.org';
    const { body } = await apply(email, {}, false);
    const id = body.data.id;
    await coordinator.post(`/volunteer-applications/manage/${id}/request-info`).send({ message: 'Which weekends are you free?' }).expect(200);
    const session = await signIn(await User.findOne({ email }));
    await session.post('/volunteer-applications/mine/reply').send({ message: 'Every second Saturday.' }).expect(200);
    await decide(id, 'Rejected').expect(400);
    await decide(id, 'Rejected', { reason: 'We have no open roles in your city yet.' }).expect(200);
    await decide(id, 'Approved').expect(409);
    await decide(id, 'Under Review').expect(200);
    await decide(id, 'Approved', { note: 'Good fit' }).expect(200);
    await decide(id, 'Rejected', { reason: 'Changed my mind' }).expect(409);
    expect(await Volunteer.countDocuments({ email })).toBe(1);
    for (const template of ['application-submitted', 'application-info', 'application-rejected', 'application-approved']) {
      expect(await EmailLog.exists({ to: email, template }), template).toBeTruthy();
    }
    const me = await session.get('/volunteers/me').expect(200);
    expect(me.body.data.approved).toBe(true);
    expect(JSON.stringify(me.body.data)).not.toContain('Good fit');
  });
});

describe('profile, tasks, attendance and certificates', () => {
  it('lets volunteers edit their own profile but not their status or assignments', async () => {
    const { session, volunteer } = await approvedVolunteer();
    await session.patch('/volunteers/me').send({ city: 'Nashik', skills: ['Photography'] }).expect(200);
    await session.patch('/volunteers/me').send({ status: 'Active', assignedCampaigns: [] }).expect(400);
    const upload = await session.post('/volunteers/me/photo').attach('file', await png(), 'new.png').expect(200);
    await session.get(`/media/${upload.body.data._id}/content`).expect(200);
    expect(String((await Volunteer.findById(volunteer._id)).profileImage)).toBe(upload.body.data._id);
  });

  it('runs a task from assignment to review, isolated between volunteers', async () => {
    const one = await approvedVolunteer();
    const two = await approvedVolunteer();
    const created = await coordinator.post('/volunteer-tasks/manage').send({ title: 'Collect books', assignedVolunteers: [String(one.volunteer._id)], dueDate: '2030-01-10' }).expect(201);
    const id = created.body.data._id;
    expect(await EmailLog.exists({ to: one.email, template: 'task-assigned' })).toBeTruthy();

    await two.session.post(`/volunteers/me/tasks/${id}/start`).expect(404);
    await one.session.post(`/volunteers/me/tasks/${id}/start`).expect(200);
    await one.session.post(`/volunteers/me/tasks/${id}/submit`).field('notes', 'Collected forty books').attach('proof', await png(), 'proof.png').expect(200);
    const task = await VolunteerTask.findById(id);
    expect(task.status).toBe('Submitted');
    const proof = task.submissions[0].proof;
    await one.session.get(`/media/${proof}/content`).expect(200);
    await two.session.get(`/media/${proof}/content`).expect(403);

    await coordinator.patch(`/volunteer-tasks/manage/${id}`).send({ status: 'Completed', reviewNotes: 'Well done' }).expect(200);
    const me = await one.session.get('/volunteers/me').expect(200);
    expect(me.body.data.history.some((h) => h.type === 'Task completed')).toBe(true);
    await one.session.post(`/volunteers/me/tasks/${id}/submit`).field('notes', 'One more thing').expect(409);
    await coordinator.delete(`/volunteer-tasks/manage/${id}`).expect(409);
  });

  it('does not show a shared task submission to the other assignee', async () => {
    const one = await approvedVolunteer();
    const two = await approvedVolunteer();
    const { body } = await coordinator.post('/volunteer-tasks/manage').send({ title: 'Shared task', assignedVolunteers: [String(one.volunteer._id), String(two.volunteer._id)] }).expect(201);
    await one.session.post(`/volunteers/me/tasks/${body.data._id}/submit`).field('notes', 'Private notes from one').expect(200);
    const view = await two.session.get('/volunteers/me').expect(200);
    expect(JSON.stringify(view.body.data.tasks)).not.toContain('Private notes from one');
  });

  it('validates task dates and active assignees', async () => {
    const { volunteer } = await approvedVolunteer();
    await coordinator.post('/volunteer-tasks/manage').send({ title: 'Bad dates', assignedVolunteers: [String(volunteer._id)], startDate: '2030-02-02', dueDate: '2030-02-01' }).expect(400);
    await coordinator.post('/volunteer-tasks/manage').send({ title: 'Nobody', assignedVolunteers: [] }).expect(400);
    await coordinator.patch(`/volunteers/manage/${volunteer._id}`).send({ status: 'Inactive' }).expect(200);
    await coordinator.post('/volunteer-tasks/manage').send({ title: 'Inactive person', assignedVolunteers: [String(volunteer._id)] }).expect(400);
  });

  it('removes dashboard access when a volunteer is made inactive', async () => {
    const { session, volunteer } = await approvedVolunteer();
    await coordinator.patch(`/volunteers/manage/${volunteer._id}`).send({ status: 'Inactive' }).expect(200);
    const me = await session.get('/volunteers/me').expect(200);
    expect(me.body.data).toMatchObject({ approved: false, inactive: true });
    await session.patch('/volunteers/me').send({ city: 'Goa' }).expect(403);
  });

  it('records attendance once per volunteer and day, in bulk or singly', async () => {
    const { volunteer, session } = await approvedVolunteer();
    const entry = { volunteer: String(volunteer._id), date: '2026-10-05', status: 'Present' };
    await coordinator.post('/attendance/manage').send(entry).expect(201);
    await coordinator.post('/attendance/manage').send(entry).expect(409);
    await coordinator.post('/attendance/manage/bulk').send({ date: '2026-10-05', entries: [{ volunteer: String(volunteer._id), status: 'Late' }] }).expect(200);
    const list = await coordinator.get(`/attendance/manage?volunteer=${volunteer._id}`).expect(200);
    expect(list.body.meta.total).toBe(1);
    expect(list.body.data[0].status).toBe('Late');
    await coordinator.post('/attendance/manage').send({ ...entry, date: '2026-10-06', checkInTime: '2026-10-06T10:00:00Z', checkOutTime: '2026-10-06T09:00:00Z' }).expect(400);
    expect((await session.get('/volunteers/me')).body.data.attendance).toHaveLength(1);
  });

  it('issues and removes private certificates', async () => {
    const { volunteer, session } = await approvedVolunteer();
    await coordinator.post(`/volunteers/manage/${volunteer._id}/certificates`).field('title', 'Service certificate').expect(400);
    await coordinator.post(`/volunteers/manage/${volunteer._id}/certificates`).field('title', 'Service certificate').attach('file', pdf(), 'cert.pdf').expect(201);
    const me = await session.get('/volunteers/me').expect(200);
    const certificate = me.body.data.volunteer.certificates[0];
    await session.get(`/media/${certificate.file._id}/content`).expect(200);
    await api().get(v1(`/media/${certificate.file._id}/content`)).expect(403);
    await coordinator.delete(`/volunteers/manage/${volunteer._id}/certificates/${certificate._id}`).expect(200);
    expect(await Media.countDocuments({ _id: certificate.file._id })).toBe(0);
  });

  it('filters the volunteer list by skill and city', async () => {
    const res = await coordinator.get('/volunteers/manage?skill=Photography&search=nashik').expect(200);
    expect(res.body.meta.total).toBeGreaterThanOrEqual(1);
  });
});
