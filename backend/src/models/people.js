import { model, makeSchema, ref, refs, req, str, noteSchema, Schema } from './base.js';
import { APPLICATION_STATUS, TASK_STATUS, ATTENDANCE_STATUS, EVENT_STATUS } from '../config/constants.js';

const profile = () => ({
  fullName: req(120),
  email: req(160, { lowercase: true }),
  phone: req(20),
  dateOfBirth: Date,
  address: str(500),
  city: str(100, { index: true }),
  education: str(300),
  skills: [{ type: String, maxlength: 80 }],
  interests: [{ type: String, maxlength: 80 }],
  workingArea: str(150),
  availability: str(150),
  experience: str(3000),
  emergencyContact: { name: str(120), phone: str(20) },
  profileImage: ref('Media'),
  resume: ref('Media'),
});

export const Volunteer = model('Volunteer', makeSchema({
  user: ref('User', { required: true, unique: true }),
  ...profile(),
  status: { type: String, enum: ['Active', 'Inactive'], default: 'Active', index: true },
  joinedAt: { type: Date, default: Date.now },
  assignedCampaigns: refs('Campaign'),
  certificates: [{ title: str(180), file: ref('Media'), issuedAt: { type: Date, default: Date.now } }],
  isSample: { type: Boolean, default: false },
}));

export const VolunteerApplication = model('VolunteerApplication', makeSchema({
  user: ref('User', { required: true, index: true }),
  ...profile(),
  motivation: req(3000),
  termsAcceptedAt: { type: Date, required: true },
  submittedAt: { type: Date, default: Date.now },
  status: { type: String, enum: APPLICATION_STATUS, default: 'Pending', index: true },
  reviewedBy: ref('User'),
  reviewNotes: [noteSchema],
  rejectionReason: str(1000),
  approvedAt: Date,
  history: [{ status: str(30), by: ref('User'), at: { type: Date, default: Date.now }, note: str(1000) }],
  isSample: { type: Boolean, default: false },
}), 'volunteerApplications');

const taskSchema = makeSchema({
  title: req(180),
  description: str(5000),
  assignedVolunteers: refs('Volunteer'),
  campaign: ref('Campaign'),
  event: ref('Event'),
  startDate: Date,
  dueDate: Date,
  location: str(250),
  status: { type: String, enum: TASK_STATUS, default: 'Assigned', index: true },
  createdBy: ref('User'),
  submissions: [{ volunteer: ref('Volunteer'), notes: str(3000), proof: ref('Media'), at: { type: Date, default: Date.now } }],
  reviewNotes: str(2000),
  completedAt: Date,
  history: [{ status: str(30), by: ref('User'), at: { type: Date, default: Date.now }, note: str(500) }],
});
taskSchema.index({ assignedVolunteers: 1, status: 1 });
export const VolunteerTask = model('VolunteerTask', taskSchema, 'volunteerTasks');

const attendanceSchema = makeSchema({
  volunteer: ref('Volunteer', { required: true }),
  event: ref('Event'),
  task: ref('VolunteerTask'),
  date: { type: Date, required: true, index: true },
  checkInTime: Date,
  checkOutTime: Date,
  status: { type: String, enum: ATTENDANCE_STATUS, required: true },
  markedBy: ref('User'),
  notes: str(1000),
});
attendanceSchema.index({ volunteer: 1, date: 1, event: 1, task: 1 }, { unique: true });
export const Attendance = model('Attendance', attendanceSchema, 'attendance');

const eventSchema = makeSchema({
  title: req(180),
  slug: req(100, { unique: true }),
  category: str(80, { index: true }),
  shortDescription: str(500),
  description: str(30000),
  coverImage: ref('Media'),
  gallery: refs('Media'),
  startDate: { type: Date, required: true, index: true },
  endDate: { type: Date, required: true },
  location: req(250),
  address: str(500),
  mapLocation: str(1000),
  campaign: ref('Campaign'),
  capacity: { type: Number, default: 0, min: 0 },
  registeredCount: { type: Number, default: 0, min: 0 },
  registrationEnabled: { type: Boolean, default: true },
  registrationDeadline: Date,
  status: { type: String, enum: EVENT_STATUS, default: 'Scheduled' },
  cancellationReason: str(600),
  published: { type: Boolean, default: false, index: true },
  featured: { type: Boolean, default: false },
  speakers: [{ name: str(120), title: str(150), bio: str(1000), photo: ref('Media'), _id: false }],
  seoTitle: str(180),
  seoDescription: str(320),
  createdBy: ref('User'),
  updatedBy: ref('User'),
  isSample: { type: Boolean, default: false },
});
export const Event = model('Event', eventSchema);

const registrationSchema = makeSchema({
  event: ref('Event', { required: true }),
  participantName: req(120),
  email: req(160, { lowercase: true, index: true }),
  phone: req(20),
  user: ref('User'),
  volunteer: ref('Volunteer'),
  registrationStatus: { type: String, enum: ['Confirmed', 'Cancelled'], default: 'Confirmed' },
  attendanceStatus: { type: String, enum: ['Not Marked', 'Attended', 'Absent'], default: 'Not Marked' },
  registrationDate: { type: Date, default: Date.now },
  feedback: { rating: { type: Number, min: 1, max: 5 }, comment: str(2000), at: Date, published: { type: Boolean, default: false } },
});
registrationSchema.index({ event: 1, email: 1 }, { unique: true, partialFilterExpression: { registrationStatus: 'Confirmed' } });
export const EventRegistration = model('EventRegistration', registrationSchema, 'eventRegistrations');
export { Schema };
