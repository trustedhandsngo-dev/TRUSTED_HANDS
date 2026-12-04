import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { EmailLog, Event, EventRegistration } from '../src/models/index.js';
import { api, publicImage, staffSession, startDatabase, stopDatabase, unique, v1 } from './helpers.js';

let manager;
let cover;
beforeAll(async () => {
  await startDatabase();
  manager = await staffSession('project-manager');
  cover = String((await publicImage())._id);
});
afterAll(stopDatabase);

const inDays = (n) => new Date(Date.now() + n * 86400000).toISOString();
async function createEvent(extra = {}) {
  const res = await manager.post('/events/manage').send({ title: `Event ${unique()}`, startDate: inDays(10), endDate: inDays(11), location: 'Town Hall', published: true, coverImage: cover, ...extra });
  expect(res.status, res.body.message).toBe(201);
  return res.body.data;
}
const register = (event, email = `p-${unique()}@example.org`, extra = {}) => api().post(v1(`/events/${event.slug}/register`)).send({ participantName: 'Nisha Rao', email, phone: '+91 98765 43210', consent: true, ...extra });

describe('events', () => {
  it('shows only published events and validates dates', async () => {
    const draft = await createEvent({ published: false });
    await api().get(v1(`/events/${draft.slug}`)).expect(404);
    await register(draft).expect(404);
    await manager.post('/events/manage').send({ title: 'Backwards', startDate: inDays(5), endDate: inDays(4), location: 'X' }).expect(400);
  });

  it('registers, confirms by email and blocks duplicates', async () => {
    const event = await createEvent();
    await register(event, 'dup@example.org').expect(201);
    await register(event, 'DUP@example.org').expect(409);
    await register(event, 'x@example.org', { consent: false }).expect(400);
    expect((await Event.findById(event._id)).registeredCount).toBe(1);
    expect(await EmailLog.exists({ to: 'dup@example.org', template: 'event-registered' })).toBeTruthy();
  });

  it('never oversells capacity under concurrent requests', async () => {
    const event = await createEvent({ capacity: 3 });
    const results = await Promise.all(Array.from({ length: 10 }, () => register(event)));
    expect(results.filter((r) => r.status === 201)).toHaveLength(3);
    expect(results.filter((r) => r.status === 409)).toHaveLength(7);
    expect((await Event.findById(event._id)).registeredCount).toBe(3);
    expect(await EventRegistration.countDocuments({ event: event._id })).toBe(3);
    const view = await api().get(v1(`/events/${event.slug}`)).expect(200);
    expect(view.body.data.event).toMatchObject({ registrationOpen: false, seatsLeft: 0 });
  });

  it('closes registration after the deadline, when disabled or cancelled', async () => {
    await register(await createEvent({ registrationDeadline: inDays(-1) })).expect(409);
    await register(await createEvent({ registrationEnabled: false })).expect(409);
    await register(await createEvent({ status: 'Cancelled', cancellationReason: 'Weather' })).expect(409);
  });

  it('frees a place when a registration is cancelled and refuses to reclaim a full one', async () => {
    const event = await createEvent({ capacity: 1 });
    const first = await register(event, 'first@example.org').expect(201);
    await manager.patch(`/event-registrations/manage/${first.body.data.id}`).send({ registrationStatus: 'Cancelled' }).expect(200);
    await register(event, 'second@example.org').expect(201);
    await manager.patch(`/event-registrations/manage/${first.body.data.id}`).send({ registrationStatus: 'Confirmed' }).expect(409);
  });

  it('notifies participants of changes and cancellation, and protects records from deletion', async () => {
    const event = await createEvent();
    await register(event, 'change@example.org').expect(201);
    await manager.patch(`/events/manage/${event._id}`).send({ location: 'New Hall' }).expect(200);
    await manager.patch(`/events/manage/${event._id}`).send({ status: 'Cancelled' }).expect(400);
    await manager.patch(`/events/manage/${event._id}`).send({ status: 'Cancelled', cancellationReason: 'Venue unavailable' }).expect(200);
    expect(await EmailLog.exists({ to: 'change@example.org', template: 'event-updated' })).toBeTruthy();
    expect(await EmailLog.exists({ to: 'change@example.org', template: 'event-cancelled' })).toBeTruthy();
    await manager.delete(`/events/manage/${event._id}`).expect(409);
  });

  it('collects feedback once through a signed link and publishes it only when approved', async () => {
    const event = await createEvent();
    const { body } = await register(event, 'fb@example.org').expect(201);
    await manager.post(`/events/manage/${event._id}/request-feedback`).expect(400);
    await Event.updateOne({ _id: event._id }, { startDate: new Date(Date.now() - 86400000) });
    await manager.post(`/events/manage/${event._id}/request-feedback`).expect(200);
    const links = await manager.get(`/events/manage/${event._id}/feedback-links`).expect(200);
    const token = new URL(links.body.data[0].url).searchParams.get('token');
    const path = `/events/feedback/${body.data.id}`;
    await api().get(v1(`${path}?token=1.bad`)).expect(403);
    await api().get(v1(`${path}?token=${token}`)).expect(200);
    await api().post(v1(path)).send({ token, rating: 6 }).expect(400);
    await api().post(v1(path)).send({ token, rating: 5, comment: 'Lovely morning' }).expect(200);
    await api().post(v1(path)).send({ token, rating: 4 }).expect(409);
    expect((await api().get(v1(`/events/${event.slug}`))).body.data.feedback).toHaveLength(0);
    await manager.patch(`/event-registrations/manage/${body.data.id}`).send({ feedbackPublished: true, attendanceStatus: 'Attended' }).expect(200);
    const shown = (await api().get(v1(`/events/${event.slug}`))).body.data.feedback;
    expect(shown).toEqual([{ name: 'Nisha', rating: 5, comment: 'Lovely morning' }]);
  });

  it('marks attendance in bulk and returns calendar and past lists', async () => {
    const event = await createEvent({ startDate: '2030-03-15T05:00:00Z', endDate: '2030-03-15T09:00:00Z' });
    const { body } = await register(event).expect(201);
    await manager.post('/event-registrations/manage/attendance').send({ ids: [body.data.id], attendanceStatus: 'Attended' }).expect(200);
    const month = await api().get(v1('/events/calendar?month=2030-03')).expect(200);
    expect(month.body.data.events.map((e) => e.slug)).toContain(event.slug);
    const december = await api().get(v1('/events/calendar?month=2030-12')).expect(200);
    expect(december.body.data.events).toHaveLength(0);
    const past = await api().get(v1('/events?when=past')).expect(200);
    expect(past.body.data.map((e) => e.slug)).not.toContain(event.slug);
  });
});
