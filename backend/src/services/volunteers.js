import { User, Volunteer, VolunteerApplication } from '../models/index.js';
import { inTransaction } from '../config/db.js';
import { withUploads } from './media.js';
import { sendEmail, notifyStaff, siteUrl } from './email.js';
import { hashPassword, createAuthToken } from './auth.js';
import { badRequest, conflict, notFound } from '../utils/ApiError.js';
import { logger } from '../utils/logger.js';

export const PROFILE_FIELDS = ['fullName', 'email', 'phone', 'dateOfBirth', 'address', 'city', 'education', 'skills', 'interests', 'workingArea', 'availability', 'experience', 'emergencyContact', 'profileImage', 'resume'];

/** Creates the applicant's account (when new) and the application. */
export async function submitApplication(input, { files, user }) {
  const { password, terms: _t, website: _w, ...fields } = input;
  let account = user;
  if (account && account.userType !== 'volunteer') throw badRequest('Sign out of the administrator account to apply as a volunteer');
  if (account) fields.email = account.email;
  else {
    if (await User.exists({ email: fields.email })) throw conflict('An account already uses this email. Sign in to see your application or apply again.');
    if (!password) throw badRequest('Choose a password', [{ field: 'password', message: 'Required to create your account' }]);
  }
  if (account && (await VolunteerApplication.exists({ user: account._id, status: { $ne: 'Rejected' } }))) throw conflict('You already have an application in progress');

  const isNew = !account;
  if (isNew) account = await User.create({ name: fields.fullName, email: fields.email, phone: fields.phone, userType: 'volunteer', passwordHash: await hashPassword(password) });
  let application;
  try {
    application = await withUploads(
      [
        { file: files?.resume?.[0], purpose: 'resume', uploadedBy: account._id },
        { file: files?.photo?.[0], purpose: 'profile-photo', uploadedBy: account._id },
      ],
      ([resume, photo]) => VolunteerApplication.create({
        ...fields, user: account._id, resume: resume?._id, profileImage: photo?._id, termsAcceptedAt: new Date(),
        history: [{ status: 'Pending', note: 'Application submitted' }],
      }),
    );
  } catch (error) {
    if (isNew) await User.deleteOne({ _id: account._id });
    throw error;
  }
  const tasks = [
    sendEmail('application-submitted', account.email, { name: account.name, url: siteUrl('/volunteer/login') }),
    notifyStaff('volunteers', 'applications.review', 'application-admin', { name: application.fullName, url: siteUrl(`/admin/volunteer-applications/${application._id}`) }),
  ];
  if (isNew) tasks.push(createAuthToken(account._id, 'verify-email', 1440).then((token) => sendEmail('verify-email', account.email, { name: account.name, url: siteUrl(`/verify-email?token=${token}`) })));
  Promise.all(tasks).catch((e) => logger.warn('Volunteer notification failed', { error: e.message }));
  return { application, isNew };
}

const TRANSITIONS = {
  Pending: ['Under Review', 'Approved', 'Rejected'],
  'Under Review': ['Approved', 'Rejected'],
  Rejected: ['Under Review'],
  Approved: [],
};

export async function changeApplicationStatus(id, { status, reason, note, user }) {
  if (status === 'Rejected' && !reason) throw badRequest('Give a reason for rejection', [{ field: 'reason', message: 'Required' }]);
  const application = await inTransaction(async (session) => {
    const current = await VolunteerApplication.findById(id).session(session);
    if (!current) throw notFound('Application');
    if (!TRANSITIONS[current.status].includes(status)) throw conflict(`An application that is ${current.status} cannot become ${status}`);
    current.status = status;
    current.reviewedBy = user._id;
    current.rejectionReason = status === 'Rejected' ? reason : '';
    current.history.push({ status, by: user._id, note: note || reason });
    if (note) current.reviewNotes.push({ note, by: user._id });
    if (status === 'Approved') {
      current.approvedAt = new Date();
      const profile = Object.fromEntries(PROFILE_FIELDS.map((k) => [k, current.get(k)]));
      await Volunteer.updateOne({ user: current.user }, { $set: { ...profile, status: 'Active' }, $setOnInsert: { user: current.user, joinedAt: new Date() } }, { upsert: true, session });
    }
    await current.save({ session });
    return current;
  });
  const template = { 'Under Review': 'application-review', Approved: 'application-approved', Rejected: 'application-rejected' }[status];
  const email = await sendEmail(template, application.email, { name: application.fullName, reason, url: siteUrl('/volunteer/login') });
  return { application, emailStatus: email.status };
}
