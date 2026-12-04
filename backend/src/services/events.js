import { Event, EventRegistration, Volunteer } from '../models/index.js';
import { inTransaction } from '../config/db.js';
import { sendEmail, siteUrl } from './email.js';
import { dateTime } from '../templates/emails.js';
import { signLink } from '../utils/crypto.js';
import { badRequest, conflict, notFound } from '../utils/ApiError.js';

/** Why registration is closed, or an empty string when it is open. */
export function closedReason(event, now = new Date()) {
  if (!event.published) return 'This event is not open';
  if (event.status === 'Cancelled') return 'This event was cancelled';
  if (event.status === 'Completed' || event.endDate <= now) return 'This event has ended';
  if (!event.registrationEnabled) return 'Online registration is not available';
  if ((event.registrationDeadline ?? event.startDate) <= now) return 'Registration has closed';
  if (event.capacity > 0 && event.registeredCount >= event.capacity) return 'All places are taken';
  return '';
}

const hasRoom = { $expr: { $or: [{ $eq: ['$capacity', 0] }, { $lt: ['$registeredCount', '$capacity'] }] } };

export const eventDetails = (event) => ({ title: event.title, when: dateTime(event.startDate), where: [event.location, event.address].filter(Boolean).join(', '), url: siteUrl(`/events/${event.slug}`) });
export const feedbackUrl = (registrationId) => siteUrl(`/events/feedback?id=${registrationId}&token=${signLink('feedback', String(registrationId), 60 * 86400)}`);

/** The seat is claimed and the registration written in one transaction, so capacity cannot be oversold. */
export async function registerForEvent(slug, input, user) {
  const event = await Event.findOne({ slug, published: true });
  if (!event) throw notFound('Event');
  const volunteer = user?.userType === 'volunteer' && user.email === input.email ? await Volunteer.findOne({ user: user._id, status: 'Active' }) : null;
  let registration;
  try {
    registration = await inTransaction(async (session) => {
      const fresh = await Event.findById(event._id).session(session);
      const reason = closedReason(fresh);
      if (reason) throw conflict(reason);
      const claimed = await Event.updateOne({ _id: event._id, ...hasRoom }, { $inc: { registeredCount: 1 } }, { session });
      if (!claimed.modifiedCount) throw conflict('All places are taken');
      const [row] = await EventRegistration.create([{ ...input, event: event._id, user: user?.email === input.email ? user._id : null, volunteer: volunteer?._id ?? null }], { session });
      return row;
    });
  } catch (error) {
    if (error.code === 11000) throw conflict('This email address is already registered for the event');
    throw error;
  }
  const email = await sendEmail('event-registered', registration.email, { name: registration.participantName, ...eventDetails(event) });
  return { registration, event, emailStatus: email.status };
}

export async function updateRegistration(id, changes) {
  const updated = await inTransaction(async (session) => {
    const row = await EventRegistration.findById(id).session(session);
    if (!row) throw notFound('Registration');
    const next = changes.registrationStatus;
    if (next && next !== row.registrationStatus) {
      if (next === 'Cancelled') await Event.updateOne({ _id: row.event, registeredCount: { $gt: 0 } }, { $inc: { registeredCount: -1 } }, { session });
      else {
        const claimed = await Event.updateOne({ _id: row.event, ...hasRoom }, { $inc: { registeredCount: 1 } }, { session });
        if (!claimed.modifiedCount) throw conflict('All places are taken');
      }
      row.registrationStatus = next;
    }
    if (changes.attendanceStatus) {
      if (row.registrationStatus === 'Cancelled' && changes.attendanceStatus === 'Attended') throw badRequest('A cancelled registration cannot be marked as attended');
      row.attendanceStatus = changes.attendanceStatus;
    }
    if (changes.feedbackPublished !== undefined) {
      if (!row.feedback?.rating) throw badRequest('There is no feedback to publish');
      row.feedback.published = changes.feedbackPublished;
    }
    await row.save({ session }).catch((e) => { if (e.code === 11000) throw conflict('This person already has a confirmed registration'); throw e; });
    return row;
  });
  if (changes.registrationStatus === 'Cancelled') {
    const event = await Event.findById(updated.event);
    await sendEmail('event-cancelled', updated.email, { name: updated.participantName, title: event.title, reason: 'Your registration was cancelled by the organiser.' });
  }
  return updated;
}

export async function notifyRegistrants(event, template, extra = {}) {
  const rows = await EventRegistration.find({ event: event._id, registrationStatus: 'Confirmed' }).limit(2000);
  let sent = 0;
  for (let i = 0; i < rows.length; i += 10) {
    await Promise.all(rows.slice(i, i + 10).map((r) => sendEmail(template, r.email, { name: r.participantName, ...eventDetails(event), ...extra, ...(template === 'event-feedback' && { url: feedbackUrl(r._id) }) })));
    sent += Math.min(10, rows.length - i);
  }
  return sent;
}
