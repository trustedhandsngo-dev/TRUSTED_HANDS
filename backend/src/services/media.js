// import { fileTypeFromBuffer } from 'file-type';
// import sharp from 'sharp';
// import {
//   Media, OrganizationInfo, HomeSection, Setting, Campaign, CampaignCategory, DonationPackage, Event, News, Gallery,
//   TeamMember, StaffRecord, AdminRecord, LibraryDocument, Donation, Receipt, Volunteer, VolunteerApplication, VolunteerTask,
// } from '../models/index.js';
// import { storage } from './storage.js';
// import { ApiError, badRequest, conflict } from '../utils/ApiError.js';
// import { logger } from '../utils/logger.js';

// const MB = 1024 * 1024;
// export const MAX_UPLOAD_BYTES = 50 * MB;
// const IMAGES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
// const VIDEOS = { 'video/mp4': 'mp4', 'video/webm': 'webm' };
// const PDF = { 'application/pdf': 'pdf' };
// const OFFICE = {
//   'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
//   'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
// };
// const LIMITS = { image: 5 * MB, video: 50 * MB, raw: 10 * MB };

// /** What each upload purpose may contain and whether the file is private. */
// export const PURPOSES = {
//   content: { types: { ...IMAGES, ...VIDEOS, ...PDF }, visibility: 'public', folder: 'content' },
//   document: { types: { ...PDF, ...OFFICE, ...IMAGES }, visibility: 'public', folder: 'library' },
//   'private-document': { types: { ...PDF, ...OFFICE, ...IMAGES }, visibility: 'private', folder: 'private-library' },
//   'record-document': { types: { ...PDF, ...OFFICE, ...IMAGES }, visibility: 'private', folder: 'records' },
//   'donation-proof': { types: { ...IMAGES, ...PDF }, visibility: 'private', folder: 'donation-proofs' },
//   receipt: { types: PDF, visibility: 'private', folder: 'receipts' },
//   resume: { types: { ...PDF, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx' }, visibility: 'private', folder: 'resumes' },
//   'profile-photo': { types: IMAGES, visibility: 'private', folder: 'volunteer-photos' },
//   'task-proof': { types: { ...IMAGES, ...PDF }, visibility: 'private', folder: 'task-proofs' },
//   certificate: { types: { ...PDF, ...IMAGES }, visibility: 'private', folder: 'certificates' },
// };

// const kindOf = (mime) => (mime.startsWith('image/') ? 'image' : mime.startsWith('video/') ? 'video' : 'raw');
// const safeName = (name) => String(name || 'file').replace(/[^\w. -]+/g, '_').slice(-120);

// /** Checks the real file signature (not the client's label) and normalises images. */
// export async function inspectFile(file, purpose) {
//   const rule = PURPOSES[purpose];
//   if (!rule) throw badRequest('Unknown upload purpose');
//   if (!file?.buffer?.length) throw badRequest('Choose a file to upload');
//   const detected = await fileTypeFromBuffer(file.buffer);
//   const mime = detected?.mime;
//   if (!mime || !rule.types[mime]) {
//     throw badRequest(`This file type is not allowed here. Accepted: ${[...new Set(Object.values(rule.types))].join(', ')}`);
//   }
//   const extension = rule.types[mime];
//   const claimed = String(file.originalname || '').split('.').pop().toLowerCase();
//   const accepted = extension === 'jpg' ? ['jpg', 'jpeg'] : [extension];
//   if (claimed && !accepted.includes(claimed)) throw badRequest('The file extension does not match the file contents');
//   const resourceType = kindOf(mime);
//   if (file.buffer.length > LIMITS[resourceType]) throw new ApiError(413, `Files of this type must be under ${LIMITS[resourceType] / MB} MB`);

//   let { buffer } = file;
//   let dimensions = {};
//   if (resourceType === 'image') {
//     try {
//       // Re-encoding strips location metadata and any bytes hidden after the image.
//       const pipeline = sharp(buffer, { limitInputPixels: 40e6 }).rotate().resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true });
//       if (mime === 'image/jpeg') pipeline.jpeg({ quality: 84, mozjpeg: true });
//       if (mime === 'image/webp') pipeline.webp({ quality: 84 });
//       const output = await pipeline.toBuffer({ resolveWithObject: true });
//       buffer = output.data;
//       dimensions = { width: output.info.width, height: output.info.height };
//     } catch {
//       throw badRequest('The image is damaged or too large to process');
//     }
//   }
//   return { buffer, mime, extension, resourceType, dimensions, rule };
// }

// export async function createMedia(file, { purpose = 'content', uploadedBy = null, ...details } = {}) {
//   const info = await inspectFile(file, purpose);
//   const stored = await storage.save({
//     buffer: info.buffer, folder: info.rule.folder, extension: info.extension,
//     resourceType: info.resourceType, visibility: info.rule.visibility,
//   });
//   try {
//     return await Media.create({
//       ...info.dimensions,
//       ...stored,
//       filename: stored.publicId.split('/').pop().includes('.') ? stored.publicId.split('/').pop() : `${stored.publicId.split('/').pop()}.${info.extension}`,
//       originalName: safeName(file.originalname),
//       resourceType: info.resourceType,
//       mimeType: info.mime,
//       fileSize: info.buffer.length,
//       visibility: info.rule.visibility,
//       purpose,
//       uploadedBy,
//       ...details,
//     });
//   } catch (error) {
//     await storage.remove({ ...stored, resourceType: info.resourceType, visibility: info.rule.visibility }).catch(() => {});
//     throw error;
//   }
// }

// export async function deleteMedia(media) {
//   if (!media) return;
//   const record = media.publicId ? media : await Media.findById(media);
//   if (!record) return;
//   await record.deleteOne();
//   await storage.remove(record).catch((e) => logger.warn('Stored file could not be removed', { id: String(record._id), error: e.message }));
// }

// /** Runs work that depends on new uploads and removes them again if it fails. */
// export async function withUploads(uploads, work) {
//   const createdMedia = [];
//   try {
//     for (const { file, ...options } of uploads) createdMedia.push(file ? await createMedia(file, options) : null);
//     return await work(createdMedia);
//   } catch (error) {
//     await Promise.all(createdMedia.filter(Boolean).map((m) => deleteMedia(m)));
//     throw error;
//   }
// }

// const USAGE = [
//   ['Organization', OrganizationInfo, ['logo', 'footerLogo', 'favicon', 'founder.photo', 'awards.image', 'registrations.document', 'photos', 'donation.upiQr', 'receipt.signature']],
//   ['Homepage', HomeSection, ['image', 'video', 'items.image']],
//   ['Campaign', Campaign, ['coverImage', 'galleryImages', 'videos', 'updates.image']],
//   ['Category', CampaignCategory, ['image']],
//   ['Donation package', DonationPackage, ['image']],
//   ['Event', Event, ['coverImage', 'gallery', 'speakers.photo']],
//   ['News', News, ['featuredImage']],
//   ['Gallery', Gallery, ['mediaItems', 'coverImage']],
//   ['Team', TeamMember, ['photograph']],
//   ['Library', LibraryDocument, ['file']],
//   ['Staff record', StaffRecord, ['documents']],
//   ['Administrative record', AdminRecord, ['documents']],
//   ['Donation', Donation, ['paymentScreenshot']],
//   ['Receipt', Receipt, ['pdf']],
//   ['Volunteer', Volunteer, ['profileImage', 'resume', 'certificates.file']],
//   ['Application', VolunteerApplication, ['profileImage', 'resume']],
//   ['Task', VolunteerTask, ['submissions.proof']],
// ];

// export async function findUsage(mediaId) {
//   const results = await Promise.all(USAGE.map(async ([label, model, paths]) => {
//     const count = await model.countDocuments({ $or: paths.map((p) => ({ [p]: mediaId })) });
//     return count ? { label, count } : null;
//   }));
//   const seo = await Setting.exists({ key: 'seo', 'value.defaultImage': String(mediaId) });
//   if (seo) results.push({ label: 'SEO settings', count: 1 });
//   return results.filter(Boolean);
// }

// export async function removeIfUnused(mediaId) {
//   if (mediaId && !(await findUsage(mediaId)).length) await deleteMedia(mediaId);
// }

// export async function assertUnused(mediaId) {
//   const usage = await findUsage(mediaId);
//   if (usage.length) throw conflict(`This file is still used by: ${usage.map((u) => `${u.label} (${u.count})`).join(', ')}. Replace it there first.`);
// }

// /** Ensures referenced media exists, is public and is of an accepted kind before content points to it. */
// export async function assertPublicMedia(ids, kinds = ['image']) {
//   const wanted = [...new Set(ids.filter(Boolean).map(String))];
//   if (!wanted.length) return;
//   const found = await Media.countDocuments({ _id: { $in: wanted }, visibility: 'public', resourceType: { $in: kinds } });
//   if (found !== wanted.length) throw badRequest(`Select a published ${kinds.join(' or ')} from the media library`);
// }

// /** Records may only point at files uploaded specifically for private records. */
// export async function assertRecordDocuments(ids) {
//   const wanted = [...new Set(ids.map(String))];
//   if (!wanted.length) return;
//   const found = await Media.countDocuments({ _id: { $in: wanted }, purpose: 'record-document' });
//   if (found !== wanted.length) throw badRequest('Upload the file as a private record document first');
// }


import { fileTypeFromBuffer } from 'file-type';
import sharp from 'sharp';
import {
  Media, OrganizationInfo, HomeSection, Setting, Campaign, CampaignCategory, DonationPackage, Event, News, Gallery,
  TeamMember, StaffRecord, AdminRecord, LibraryDocument, Donation, Receipt, Volunteer, VolunteerApplication, VolunteerTask,
} from '../models/index.js';
import { storage } from './storage.js';
import { ApiError, badRequest, conflict } from '../utils/ApiError.js';
import { logger } from '../utils/logger.js';
import { env } from '../config/env.js';

const MB = 1024 * 1024;
export const MAX_UPLOAD_BYTES = 50 * MB;
const IMAGES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const VIDEOS = { 'video/mp4': 'mp4', 'video/webm': 'webm' };
const PDF = { 'application/pdf': 'pdf' };
const OFFICE = {
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
};
const LIMITS = { image: 5 * MB, video: 50 * MB, raw: 50 * MB };
/** Reports and library files may be large scans, so images in these collections get the document limit too. */
const DOCUMENT_PURPOSES = new Set(['document', 'private-document', 'record-document']);
const limitFor = (resourceType, purpose) => {
  const ours = DOCUMENT_PURPOSES.has(purpose) && resourceType !== 'video' ? 50 * MB : LIMITS[resourceType];
  // The storage plan has its own ceiling for images and documents, so say so before the upload is attempted.
  return resourceType === 'video' ? ours : Math.min(ours, env.storageMaxBytes);
};

/** What each upload purpose may contain and whether the file is private. */
export const PURPOSES = {
  content: { types: { ...IMAGES, ...VIDEOS, ...PDF }, visibility: 'public', folder: 'content' },
  document: { types: { ...PDF, ...OFFICE, ...IMAGES }, visibility: 'public', folder: 'library' },
  'donor-photo': { types: IMAGES, visibility: 'public', folder: 'donor-photos' },
  'private-document': { types: { ...PDF, ...OFFICE, ...IMAGES }, visibility: 'private', folder: 'private-library' },
  'record-document': { types: { ...PDF, ...OFFICE, ...IMAGES }, visibility: 'private', folder: 'records' },
  'donation-proof': { types: { ...IMAGES, ...PDF }, visibility: 'private', folder: 'donation-proofs' },
  receipt: { types: PDF, visibility: 'private', folder: 'receipts' },
  resume: { types: { ...PDF, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx' }, visibility: 'private', folder: 'resumes' },
  'profile-photo': { types: IMAGES, visibility: 'private', folder: 'volunteer-photos' },
  'task-proof': { types: { ...IMAGES, ...PDF }, visibility: 'private', folder: 'task-proofs' },
  certificate: { types: { ...PDF, ...IMAGES }, visibility: 'private', folder: 'certificates' },
};

const kindOf = (mime) => (mime.startsWith('image/') ? 'image' : mime.startsWith('video/') ? 'video' : 'raw');
const safeName = (name) => String(name || 'file').replace(/[^\w. -]+/g, '_').slice(-120);

/** Checks the real file signature (not the client's label) and normalises images. */
export async function inspectFile(file, purpose) {
  const rule = PURPOSES[purpose];
  if (!rule) throw badRequest('Unknown upload purpose');
  if (!file?.buffer?.length) throw badRequest('Choose a file to upload');
  const detected = await fileTypeFromBuffer(file.buffer);
  const mime = detected?.mime;
  if (!mime || !rule.types[mime]) {
    throw badRequest(`This file type is not allowed here. Accepted: ${[...new Set(Object.values(rule.types))].join(', ')}`);
  }
  const extension = rule.types[mime];
  const claimed = String(file.originalname || '').split('.').pop().toLowerCase();
  const accepted = extension === 'jpg' ? ['jpg', 'jpeg'] : [extension];
  if (claimed && !accepted.includes(claimed)) throw badRequest('The file extension does not match the file contents');
  const resourceType = kindOf(mime);
  const limit = limitFor(resourceType, purpose);
  if (file.buffer.length > limit) throw new ApiError(413, `Files of this type must be under ${limit / MB} MB`);

  let { buffer } = file;
  let dimensions = {};
  if (resourceType === 'image') {
    try {
      // Re-encoding strips location metadata and any bytes hidden after the image.
      const pipeline = sharp(buffer, { limitInputPixels: 40e6 }).rotate().resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true });
      if (mime === 'image/jpeg') pipeline.jpeg({ quality: 84, mozjpeg: true });
      if (mime === 'image/webp') pipeline.webp({ quality: 84 });
      const output = await pipeline.toBuffer({ resolveWithObject: true });
      buffer = output.data;
      dimensions = { width: output.info.width, height: output.info.height };
    } catch {
      throw badRequest('The image is damaged or too large to process');
    }
  }
  return { buffer, mime, extension, resourceType, dimensions, rule };
}

export async function createMedia(file, { purpose = 'content', uploadedBy = null, ...details } = {}) {
  const info = await inspectFile(file, purpose);
  const stored = await storage.save({
    buffer: info.buffer, folder: info.rule.folder, extension: info.extension,
    resourceType: info.resourceType, visibility: info.rule.visibility,
  });
  try {
    return await Media.create({
      ...info.dimensions,
      ...stored,
      filename: stored.publicId.split('/').pop().includes('.') ? stored.publicId.split('/').pop() : `${stored.publicId.split('/').pop()}.${info.extension}`,
      originalName: safeName(file.originalname),
      resourceType: info.resourceType,
      mimeType: info.mime,
      fileSize: info.buffer.length,
      visibility: info.rule.visibility,
      purpose,
      uploadedBy,
      ...details,
    });
  } catch (error) {
    await storage.remove({ ...stored, resourceType: info.resourceType, visibility: info.rule.visibility }).catch(() => {});
    throw error;
  }
}

export async function deleteMedia(media) {
  if (!media) return;
  const record = media.publicId ? media : await Media.findById(media);
  if (!record) return;
  await record.deleteOne();
  await storage.remove(record).catch((e) => logger.warn('Stored file could not be removed', { id: String(record._id), error: e.message }));
}

/** Runs work that depends on new uploads and removes them again if it fails. */
export async function withUploads(uploads, work) {
  const createdMedia = [];
  try {
    for (const { file, ...options } of uploads) createdMedia.push(file ? await createMedia(file, options) : null);
    return await work(createdMedia);
  } catch (error) {
    await Promise.all(createdMedia.filter(Boolean).map((m) => deleteMedia(m)));
    throw error;
  }
}

const USAGE = [
  ['Organization', OrganizationInfo, ['logo', 'footerLogo', 'favicon', 'founder.photo', 'awards.image', 'registrations.document', 'photos', 'donation.upiQr', 'receipt.signature']],
  ['Homepage', HomeSection, ['image', 'video', 'items.image', 'reels.video', 'reels.cover']],
  ['Campaign', Campaign, ['coverImage', 'galleryImages', 'videos', 'updates.image']],
  ['Category', CampaignCategory, ['image']],
  ['Donation package', DonationPackage, ['image']],
  ['Event', Event, ['coverImage', 'gallery', 'speakers.photo']],
  ['News', News, ['featuredImage']],
  ['Gallery', Gallery, ['mediaItems', 'coverImage']],
  ['Team', TeamMember, ['photograph']],
  ['Library', LibraryDocument, ['file']],
  ['Staff record', StaffRecord, ['documents']],
  ['Administrative record', AdminRecord, ['documents']],
  ['Donation', Donation, ['paymentScreenshot', 'donorPhoto']],
  ['Receipt', Receipt, ['pdf']],
  ['Volunteer', Volunteer, ['profileImage', 'resume', 'certificates.file']],
  ['Application', VolunteerApplication, ['profileImage', 'resume']],
  ['Task', VolunteerTask, ['submissions.proof']],
];

export async function findUsage(mediaId) {
  const results = await Promise.all(USAGE.map(async ([label, model, paths]) => {
    const count = await model.countDocuments({ $or: paths.map((p) => ({ [p]: mediaId })) });
    return count ? { label, count } : null;
  }));
  const seo = await Setting.exists({ key: 'seo', 'value.defaultImage': String(mediaId) });
  if (seo) results.push({ label: 'SEO settings', count: 1 });
  return results.filter(Boolean);
}

export async function removeIfUnused(mediaId) {
  if (mediaId && !(await findUsage(mediaId)).length) await deleteMedia(mediaId);
}

export async function assertUnused(mediaId) {
  const usage = await findUsage(mediaId);
  if (usage.length) throw conflict(`This file is still used by: ${usage.map((u) => `${u.label} (${u.count})`).join(', ')}. Replace it there first.`);
}

/** Ensures referenced media exists, is public and is of an accepted kind before content points to it. */
export async function assertPublicMedia(ids, kinds = ['image']) {
  const wanted = [...new Set(ids.filter(Boolean).map(String))];
  if (!wanted.length) return;
  const found = await Media.countDocuments({ _id: { $in: wanted }, visibility: 'public', resourceType: { $in: kinds } });
  if (found !== wanted.length) throw badRequest(`Select a published ${kinds.join(' or ')} from the media library`);
}

/** Records may only point at files uploaded specifically for private records. */
export async function assertRecordDocuments(ids) {
  const wanted = [...new Set(ids.map(String))];
  if (!wanted.length) return;
  const found = await Media.countDocuments({ _id: { $in: wanted }, purpose: 'record-document' });
  if (found !== wanted.length) throw badRequest('Upload the file as a private record document first');
}