// import { model, makeSchema, ref, refs, req, str, noteSchema, Schema } from './base.js';
// import { SECTION_TYPES, INQUIRY_STATUS, NEWS_STATUS, STAFF_TYPES, STAFF_STATUS, ADMIN_RECORD_TYPES } from '../config/constants.js';
// import { env } from '../config/env.js';

// const mediaSchema = makeSchema(
//   {
//     filename: req(200),
//     originalName: str(200),
//     resourceType: { type: String, enum: ['image', 'video', 'raw'], required: true, index: true },
//     mimeType: req(100),
//     fileSize: { type: Number, required: true },
//     provider: { type: String, enum: ['cloudinary', 'local'], required: true },
//     publicId: req(300, { index: true }),
//     secureUrl: str(600),
//     version: Number,
//     width: Number,
//     height: Number,
//     altText: str(250),
//     caption: str(400),
//     category: str(80),
//     purpose: { type: String, default: 'content', index: true },
//     uploadedBy: ref('User'),
//     visibility: { type: String, enum: ['public', 'private'], default: 'public', index: true },
//     isSample: { type: Boolean, default: false },
//   },
//   {
//     toJSON: {
//       transform: (doc, out) => {
//         // Private files never expose a storage address; they are read through the guarded content route.
//         if (doc.visibility === 'private') out.url = `/api/v1/media/${doc._id}/content`;
//         else if (doc.provider === 'cloudinary') out.url = doc.secureUrl;
//         else out.url = `/api/v1/media/${doc._id}/content?v=${doc.updatedAt?.getTime() ?? 0}`;
//         delete out.publicId;
//         delete out.secureUrl;
//         delete out.provider;
//         if (env.isProd) delete out.filename;
//         return out;
//       },
//     },
//   },
// );
// export const Media = model('Media', mediaSchema);

// export const OrganizationInfo = model('OrganizationInfo', makeSchema(
//   {
//     singleton: { type: String, default: 'main', unique: true, immutable: true },
//     name: req(150),
//     websiteName: str(150),
//     tagline: str(250),
//     description: str(600),
//     introduction: str(5000),
//     history: str(8000),
//     mission: str(2000),
//     vision: str(2000),
//     values: [{ title: str(100), description: str(600), _id: false }],
//     objectives: [{ type: String, maxlength: 600 }],
//     approach: str(5000),
//     areasOfWork: [{ title: str(100), description: str(600), _id: false }],
//     founder: { name: str(120), designation: str(120), message: str(5000), biography: str(3000), photo: ref('Media') },
//     structure: [{ title: str(120), description: str(600), _id: false }],
//     achievements: [{ title: str(150), description: str(600), year: str(10), _id: false }],
//     awards: [{ title: str(150), description: str(600), year: str(10), image: ref('Media'), _id: false }],
//     registrations: [{ label: str(120), number: str(120), notes: str(300), document: ref('Media'), visible: { type: Boolean, default: false }, _id: false }],
//     photos: refs('Media'),
//     address: str(500),
//     phone: str(30),
//     email: str(160),
//     emergencyContact: str(60),
//     officeHours: str(200),
//     mapEmbedUrl: str(1000),
//     mapLink: str(1000),
//     social: { facebook: str(300), instagram: str(300), x: str(300), youtube: str(300), linkedin: str(300), whatsapp: str(300) },
//     logo: ref('Media'),
//     footerLogo: ref('Media'),
//     favicon: ref('Media'),
//     colors: { primary: str(7, { default: '#174D3C' }), secondary: str(7, { default: '#23845B' }), accent: str(7, { default: '#E8B85C' }) },
//     footerText: str(800),
//     copyrightText: str(250),
//     donation: {
//       upiId: str(120),
//       upiName: str(150),
//       upiQr: ref('Media'),
//       bank: { accountHolder: str(150), bankName: str(150), accountNumber: str(40), ifsc: str(20), branch: str(150), accountType: str(40) },
//       instructions: str(3000),
//       minimumAmount: { type: Number, default: 10, min: 1 },
//       suggestedAmounts: { type: [Number], default: [500, 1000, 2500, 5000] },
//     },
//     tax: { enabled80G: { type: Boolean, default: false }, statement: str(1500), approvalNumber: str(120) },
//     receipt: { prefix: str(12, { default: 'RCPT' }), signatoryName: str(120), signatoryTitle: str(120), signature: ref('Media'), footerNote: str(600) },
//     isSample: { type: Boolean, default: false },
//   },
//   { minimize: false },
// ), 'organizationInfo');

// export const Setting = model('Setting', makeSchema({
//   key: req(60, { unique: true }),
//   value: { type: Schema.Types.Mixed, required: true },
//   updatedBy: ref('User'),
// }, { minimize: false }));

// const buttonSchema = new Schema({ label: str(60), url: str(300), style: { type: String, enum: ['primary', 'secondary'], default: 'primary' } }, { _id: false });
// export const HomeSection = model('HomeSection', makeSchema({
//   type: { type: String, enum: SECTION_TYPES, required: true },
//   eyebrow: str(100),
//   title: str(200),
//   description: str(1500),
//   image: ref('Media'),
//   video: ref('Media'),
//   buttons: [buttonSchema],
//   items: [{ title: str(150), description: str(800), value: str(60), url: str(300), image: ref('Media'), _id: false }],
//   featured: [{ type: Schema.Types.ObjectId }],
//   limit: { type: Number, default: 3, min: 1, max: 12 },
//   background: { type: String, enum: ['paper', 'white', 'tint', 'dark'], default: 'paper' },
//   enabled: { type: Boolean, default: true },
//   displayOrder: { type: Number, default: 0, index: true },
//   isSample: { type: Boolean, default: false },
// }), 'homeSections');

// export const Page = model('Page', makeSchema({
//   slug: req(90, { unique: true }),
//   title: req(180),
//   summary: str(400),
//   content: str(60000),
//   items: [{ question: str(300), answer: str(3000), group: str(80), _id: false }],
//   published: { type: Boolean, default: true },
//   needsReview: { type: Boolean, default: false },
//   seoTitle: str(180),
//   seoDescription: str(320),
//   updatedBy: ref('User'),
// }));

// export const StaffRecord = model('StaffRecord', makeSchema({
//   fullName: req(120),
//   employeeCode: str(40),
//   designation: str(120),
//   department: str(120, { index: true }),
//   employmentType: { type: String, enum: STAFF_TYPES, default: 'Employee' },
//   status: { type: String, enum: STAFF_STATUS, default: 'Active', index: true },
//   email: str(160, { lowercase: true }),
//   phone: str(20),
//   address: str(500),
//   emergencyContact: { name: str(120), phone: str(20) },
//   joinedOn: Date,
//   endedOn: Date,
//   teamMember: ref('TeamMember'),
//   documents: refs('Media'),
//   isSample: { type: Boolean, default: false },
//   notes: str(3000),
//   createdBy: ref('User'),
//   updatedBy: ref('User'),
// }), 'staffRecords');

// export const AdminRecord = model('AdminRecord', makeSchema({
//   title: req(180),
//   recordType: { type: String, enum: ADMIN_RECORD_TYPES, required: true, index: true },
//   referenceNumber: str(80),
//   recordDate: { type: Date, index: true },
//   expiresOn: Date,
//   description: str(3000),
//   documents: refs('Media'),
//   isSample: { type: Boolean, default: false },
//   createdBy: ref('User'),
//   updatedBy: ref('User'),
// }), 'adminRecords');

// export const TeamMember = model('TeamMember', makeSchema({
//   name: req(120),
//   designation: req(120),
//   group: { type: String, enum: ['Leadership', 'Team'], default: 'Team' },
//   department: str(100),
//   photograph: ref('Media'),
//   biography: str(3000),
//   socialLinks: { linkedin: str(300), x: str(300), email: str(160) },
//   displayOrder: { type: Number, default: 0 },
//   active: { type: Boolean, default: true, index: true },
//   joinedOn: Date,
//   privateNotes: str(3000),
//   isSample: { type: Boolean, default: false },
// }), 'teamMembers');

// const newsSchema = makeSchema({
//   title: req(200),
//   slug: req(100, { unique: true }),
//   excerpt: str(500),
//   content: str(60000),
//   featuredImage: ref('Media'),
//   author: str(120),
//   category: str(80, { index: true }),
//   tags: [{ type: String, trim: true, maxlength: 40 }],
//   campaign: ref('Campaign', { index: true }),
//   featured: { type: Boolean, default: false },
//   seoTitle: str(180),
//   seoDescription: str(320),
//   status: { type: String, enum: NEWS_STATUS, default: 'Draft' },
//   publishedAt: Date,
//   createdBy: ref('User'),
//   updatedBy: ref('User'),
//   isSample: { type: Boolean, default: false },
// });
// newsSchema.index({ status: 1, publishedAt: -1 });
// export const News = model('News', newsSchema, 'news');

// export const Gallery = model('Gallery', makeSchema({
//   title: req(180),
//   slug: req(100, { unique: true }),
//   description: str(1000),
//   category: str(80, { index: true }),
//   campaign: ref('Campaign', { index: true }),
//   event: ref('Event', { index: true }),
//   mediaItems: refs('Media'),
//   coverImage: ref('Media'),
//   published: { type: Boolean, default: false, index: true },
//   displayOrder: { type: Number, default: 0 },
//   isSample: { type: Boolean, default: false },
// }), 'galleries');

// export const LibraryDocument = model('LibraryDocument', makeSchema({
//   title: req(200),
//   slug: req(100, { unique: true }),
//   description: str(2000),
//   category: req(80, { index: true }),
//   campaign: ref('Campaign'),
//   file: ref('Media', { required: true }),
//   fileType: str(100),
//   fileSize: Number,
//   publicationDate: { type: Date, default: Date.now, index: true },
//   visibility: { type: String, enum: ['public', 'private'], default: 'public' },
//   published: { type: Boolean, default: false, index: true },
//   downloadEnabled: { type: Boolean, default: true },
//   archived: { type: Boolean, default: false },
//   downloadCount: { type: Number, default: 0 },
//   uploadedBy: ref('User'),
//   isSample: { type: Boolean, default: false },
// }), 'libraryDocuments');

// const inquirySchema = makeSchema({
//   name: req(120),
//   email: req(160, { lowercase: true }),
//   phone: str(20),
//   subject: str(200),
//   message: req(5000),
//   status: { type: String, enum: INQUIRY_STATUS, default: 'New', index: true },
//   assignedTo: ref('User', { index: true }),
//   adminNotes: [noteSchema],
//   responseSummary: str(3000),
//   respondedAt: Date,
// });
// inquirySchema.index({ createdAt: -1 });
// export const Inquiry = model('Inquiry', inquirySchema);

// export const Subscriber = model('Subscriber', makeSchema({
//   email: req(160, { lowercase: true, unique: true }),
//   name: str(120),
//   status: { type: String, enum: ['subscribed', 'unsubscribed'], default: 'subscribed', index: true },
//   consentAt: Date,
//   unsubscribedAt: Date,
// }));

// export const Report = model('Report', makeSchema({
//   type: req(60, { index: true }),
//   format: req(10),
//   filters: Schema.Types.Mixed,
//   rowCount: Number,
//   fileName: str(200),
//   generatedBy: ref('User'),
// }));

// export const EmailLog = model('EmailLog', makeSchema({
//   to: req(160),
//   template: req(60, { index: true }),
//   subject: req(250),
//   status: { type: String, enum: ['sent', 'logged', 'failed'], required: true, index: true },
//   error: str(500),
//   providerId: str(200),
//   html: String,
// }), 'emailLogs');

// export const Backup = model('Backup', makeSchema({
//   fileName: req(200),
//   size: Number,
//   checksum: str(80),
//   status: { type: String, enum: ['running', 'completed', 'failed'], default: 'running' },
//   trigger: { type: String, enum: ['manual', 'scheduled', 'cli'], default: 'manual' },
//   counts: Schema.Types.Mixed,
//   remoteCopy: str(300),
//   error: str(500),
//   createdBy: ref('User'),
//   restoreTestedAt: Date,
//   restoreTestPassed: Boolean,
// }));

// export const Counter = model('Counter', new Schema({ _id: String, seq: { type: Number, default: 0 } }, { versionKey: false }));



import { model, makeSchema, ref, refs, req, str, noteSchema, Schema } from './base.js';
import { SECTION_TYPES, INQUIRY_STATUS, NEWS_STATUS, STAFF_TYPES, STAFF_STATUS, ADMIN_RECORD_TYPES } from '../config/constants.js';
import { env } from '../config/env.js';

const mediaSchema = makeSchema(
  {
    filename: req(200),
    originalName: str(200),
    resourceType: { type: String, enum: ['image', 'video', 'raw'], required: true, index: true },
    mimeType: req(100),
    fileSize: { type: Number, required: true },
    provider: { type: String, enum: ['cloudinary', 'local'], required: true },
    publicId: req(300, { index: true }),
    secureUrl: str(600),
    version: Number,
    width: Number,
    height: Number,
    altText: str(250),
    caption: str(400),
    category: str(80),
    purpose: { type: String, default: 'content', index: true },
    uploadedBy: ref('User'),
    visibility: { type: String, enum: ['public', 'private'], default: 'public', index: true },
    isSample: { type: Boolean, default: false },
  },
  {
    toJSON: {
      transform: (doc, out) => {
        // Private files never expose a storage address; they are read through the guarded content route.
        if (doc.visibility === 'private') out.url = `/api/v1/media/${doc._id}/content`;
        else if (doc.provider === 'cloudinary') out.url = doc.secureUrl;
        else out.url = `/api/v1/media/${doc._id}/content?v=${doc.updatedAt?.getTime() ?? 0}`;
        delete out.publicId;
        delete out.secureUrl;
        delete out.provider;
        if (env.isProd) delete out.filename;
        return out;
      },
    },
  },
);
export const Media = model('Media', mediaSchema);

export const OrganizationInfo = model('OrganizationInfo', makeSchema(
  {
    singleton: { type: String, default: 'main', unique: true, immutable: true },
    name: req(150),
    websiteName: str(150),
    tagline: str(250),
    description: str(600),
    introduction: str(5000),
    history: str(8000),
    mission: str(2000),
    vision: str(2000),
    values: [{ title: str(100), description: str(600), _id: false }],
    objectives: [{ type: String, maxlength: 600 }],
    approach: str(5000),
    areasOfWork: [{ title: str(100), description: str(600), _id: false }],
    founder: { name: str(120), designation: str(120), message: str(5000), biography: str(3000), photo: ref('Media') },
    structure: [{ title: str(120), description: str(600), _id: false }],
    achievements: [{ title: str(150), description: str(600), year: str(10), _id: false }],
    awards: [{ title: str(150), description: str(600), year: str(10), image: ref('Media'), _id: false }],
    registrations: [{ label: str(120), number: str(120), notes: str(300), document: ref('Media'), visible: { type: Boolean, default: false }, _id: false }],
    photos: refs('Media'),
    address: str(500),
    phone: str(30),
    email: str(160),
    emergencyContact: str(60),
    officeHours: str(200),
    mapEmbedUrl: str(1000),
    mapLink: str(1000),
    social: { facebook: str(300), instagram: str(300), x: str(300), youtube: str(300), linkedin: str(300), whatsapp: str(300) },
    logo: ref('Media'),
    footerLogo: ref('Media'),
    favicon: ref('Media'),
    colors: { primary: str(7, { default: '#174D3C' }), secondary: str(7, { default: '#23845B' }), accent: str(7, { default: '#E8B85C' }) },
    footerText: str(800),
    copyrightText: str(250),
    donation: {
      upiId: str(120),
      upiName: str(150),
      upiQr: ref('Media'),
      bank: { accountHolder: str(150), bankName: str(150), accountNumber: str(40), ifsc: str(20), branch: str(150), accountType: str(40) },
      instructions: str(3000),
      minimumAmount: { type: Number, default: 10, min: 1 },
      suggestedAmounts: { type: [Number], default: [500, 1000, 2500, 5000] },
    },
    tax: { enabled80G: { type: Boolean, default: false }, statement: str(1500), approvalNumber: str(120) },
    receipt: { prefix: str(12, { default: 'RCPT' }), signatoryName: str(120), signatoryTitle: str(120), signature: ref('Media'), footerNote: str(600) },
    isSample: { type: Boolean, default: false },
  },
  { minimize: false },
), 'organizationInfo');

export const Setting = model('Setting', makeSchema({
  key: req(60, { unique: true }),
  value: { type: Schema.Types.Mixed, required: true },
  updatedBy: ref('User'),
}, { minimize: false }));

const buttonSchema = new Schema({ label: str(60), url: str(300), style: { type: String, enum: ['primary', 'secondary'], default: 'primary' } }, { _id: false });
export const HomeSection = model('HomeSection', makeSchema({
  type: { type: String, enum: SECTION_TYPES, required: true },
  eyebrow: str(100),
  title: str(200),
  description: str(1500),
  image: ref('Media'),
  video: ref('Media'),
  buttons: [buttonSchema],
  items: [{ title: str(150), description: str(800), value: str(60), url: str(300), image: ref('Media'), _id: false }],
  reels: [{ title: str(150), video: ref('Media'), cover: ref('Media'), url: str(300), _id: false }],
  // Google reviews section: where to read and write reviews, plus an optional rating summary.
  reviewsUrl: str(1000),
  reviewWriteUrl: str(1000),
  rating: { type: Number, min: 0, max: 5 },
  reviewCount: { type: Number, min: 0 },
  featured: [{ type: Schema.Types.ObjectId }],
  sortBy: { type: String, enum: ['recent', 'top'], default: 'recent' },
  limit: { type: Number, default: 3, min: 1, max: 12 },
  background: { type: String, enum: ['paper', 'white', 'tint', 'dark'], default: 'paper' },
  enabled: { type: Boolean, default: true },
  displayOrder: { type: Number, default: 0, index: true },
  isSample: { type: Boolean, default: false },
}), 'homeSections');

export const Page = model('Page', makeSchema({
  slug: req(90, { unique: true }),
  title: req(180),
  summary: str(400),
  content: str(60000),
  items: [{ question: str(300), answer: str(3000), group: str(80), _id: false }],
  published: { type: Boolean, default: true },
  needsReview: { type: Boolean, default: false },
  seoTitle: str(180),
  seoDescription: str(320),
  updatedBy: ref('User'),
}));

export const StaffRecord = model('StaffRecord', makeSchema({
  fullName: req(120),
  employeeCode: str(40),
  designation: str(120),
  department: str(120, { index: true }),
  employmentType: { type: String, enum: STAFF_TYPES, default: 'Employee' },
  status: { type: String, enum: STAFF_STATUS, default: 'Active', index: true },
  email: str(160, { lowercase: true }),
  phone: str(20),
  address: str(500),
  emergencyContact: { name: str(120), phone: str(20) },
  joinedOn: Date,
  endedOn: Date,
  teamMember: ref('TeamMember'),
  documents: refs('Media'),
  isSample: { type: Boolean, default: false },
  notes: str(3000),
  createdBy: ref('User'),
  updatedBy: ref('User'),
}), 'staffRecords');

export const AdminRecord = model('AdminRecord', makeSchema({
  title: req(180),
  recordType: { type: String, enum: ADMIN_RECORD_TYPES, required: true, index: true },
  referenceNumber: str(80),
  recordDate: { type: Date, index: true },
  expiresOn: Date,
  description: str(3000),
  documents: refs('Media'),
  isSample: { type: Boolean, default: false },
  createdBy: ref('User'),
  updatedBy: ref('User'),
}), 'adminRecords');

export const TeamMember = model('TeamMember', makeSchema({
  name: req(120),
  designation: req(120),
  group: { type: String, enum: ['Leadership', 'Team'], default: 'Team' },
  department: str(100),
  photograph: ref('Media'),
  biography: str(3000),
  socialLinks: { linkedin: str(300), x: str(300), facebook: str(300), instagram: str(300), youtube: str(300), whatsapp: str(300), email: str(160) },
  displayOrder: { type: Number, default: 0 },
  active: { type: Boolean, default: true, index: true },
  joinedOn: Date,
  privateNotes: str(3000),
  isSample: { type: Boolean, default: false },
}), 'teamMembers');

const newsSchema = makeSchema({
  title: req(200),
  slug: req(100, { unique: true }),
  excerpt: str(500),
  content: str(60000),
  featuredImage: ref('Media'),
  author: str(120),
  category: str(80, { index: true }),
  tags: [{ type: String, trim: true, maxlength: 40 }],
  campaign: ref('Campaign', { index: true }),
  featured: { type: Boolean, default: false },
  seoTitle: str(180),
  seoDescription: str(320),
  status: { type: String, enum: NEWS_STATUS, default: 'Draft' },
  publishedAt: Date,
  createdBy: ref('User'),
  updatedBy: ref('User'),
  isSample: { type: Boolean, default: false },
});
newsSchema.index({ status: 1, publishedAt: -1 });
export const News = model('News', newsSchema, 'news');

export const Gallery = model('Gallery', makeSchema({
  title: req(180),
  slug: req(100, { unique: true }),
  description: str(1000),
  category: str(80, { index: true }),
  campaign: ref('Campaign', { index: true }),
  event: ref('Event', { index: true }),
  mediaItems: refs('Media'),
  coverImage: ref('Media'),
  published: { type: Boolean, default: false, index: true },
  displayOrder: { type: Number, default: 0 },
  isSample: { type: Boolean, default: false },
}), 'galleries');

export const LibraryDocument = model('LibraryDocument', makeSchema({
  title: req(200),
  slug: req(100, { unique: true }),
  description: str(2000),
  category: req(80, { index: true }),
  campaign: ref('Campaign'),
  file: ref('Media', { required: true }),
  fileType: str(100),
  fileSize: Number,
  publicationDate: { type: Date, default: Date.now, index: true },
  visibility: { type: String, enum: ['public', 'private'], default: 'public' },
  published: { type: Boolean, default: false, index: true },
  downloadEnabled: { type: Boolean, default: true },
  archived: { type: Boolean, default: false },
  downloadCount: { type: Number, default: 0 },
  uploadedBy: ref('User'),
  isSample: { type: Boolean, default: false },
}), 'libraryDocuments');

const inquirySchema = makeSchema({
  name: req(120),
  email: req(160, { lowercase: true }),
  phone: str(20),
  subject: str(200),
  message: req(5000),
  status: { type: String, enum: INQUIRY_STATUS, default: 'New', index: true },
  assignedTo: ref('User', { index: true }),
  adminNotes: [noteSchema],
  responseSummary: str(3000),
  respondedAt: Date,
});
inquirySchema.index({ createdAt: -1 });
export const Inquiry = model('Inquiry', inquirySchema);

export const Subscriber = model('Subscriber', makeSchema({
  email: req(160, { lowercase: true, unique: true }),
  name: str(120),
  status: { type: String, enum: ['subscribed', 'unsubscribed'], default: 'subscribed', index: true },
  consentAt: Date,
  unsubscribedAt: Date,
}));

export const Report = model('Report', makeSchema({
  type: req(60, { index: true }),
  format: req(10),
  filters: Schema.Types.Mixed,
  rowCount: Number,
  fileName: str(200),
  generatedBy: ref('User'),
}));

export const EmailLog = model('EmailLog', makeSchema({
  to: req(160),
  template: req(60, { index: true }),
  subject: req(250),
  status: { type: String, enum: ['sent', 'logged', 'failed'], required: true, index: true },
  error: str(500),
  providerId: str(200),
  html: String,
}), 'emailLogs');

export const Backup = model('Backup', makeSchema({
  fileName: req(200),
  size: Number,
  checksum: str(80),
  status: { type: String, enum: ['running', 'completed', 'failed'], default: 'running' },
  trigger: { type: String, enum: ['manual', 'scheduled', 'cli'], default: 'manual' },
  counts: Schema.Types.Mixed,
  remoteCopy: str(300),
  error: str(500),
  createdBy: ref('User'),
  restoreTestedAt: Date,
  restoreTestPassed: Boolean,
}));

export const Counter = model('Counter', new Schema({ _id: String, seq: { type: Number, default: 0 } }, { versionKey: false }));