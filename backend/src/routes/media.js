import { Router } from 'express';
import { z } from 'zod';
import sharp from 'sharp';
import { Media, Volunteer, VolunteerApplication, VolunteerTask } from '../models/index.js';
import { createMedia, deleteMedia, findUsage, assertUnused, inspectFile } from '../services/media.js';
import { storage } from '../services/storage.js';
import { audit } from '../services/audit.js';
import { staff, identify } from '../middleware/auth.js';
import { validate, parse } from '../middleware/validate.js';
import { manyFiles, singleFile } from '../middleware/upload.js';
import { rejectUnsafeInput, limiter } from '../middleware/security.js';
import { hasPermission, hasAny } from '../config/permissions.js';
import { allOf, paginate, parsePaging, parseSort, searchFilter, pickFilters } from '../utils/query.js';
import { ok, created, paged } from '../utils/respond.js';
import { badRequest, forbidden, notFound } from '../utils/ApiError.js';
import { idParam, optionalText } from '../validators/common.js';

const LIBRARY = ['content', 'document', 'private-document', 'record-document'];
const PRIVATE_ACCESS = {
  'donation-proof': ['donations.view'], receipt: ['receipts.view'], resume: ['volunteers.view', 'applications.view'], 'profile-photo': ['volunteers.view', 'applications.view'],
  certificate: ['volunteers.view'], 'task-proof': ['tasks.view'], 'private-document': ['library.manage'], 'record-document': ['records.view', 'records.manage'],
};

/** A volunteer may read files that belong to their own application, profile or tasks. */
async function ownsFile(user, media) {
  if (user.userType !== 'volunteer') return false;
  const id = media._id;
  const volunteer = await Volunteer.findOne({ user: user._id });
  if (await VolunteerApplication.exists({ user: user._id, $or: [{ resume: id }, { profileImage: id }] })) return true;
  if (!volunteer) return false;
  if ([volunteer.resume, volunteer.profileImage, ...volunteer.certificates.map((c) => c.file)].some((v) => String(v) === String(id))) return true;
  return Boolean(await VolunteerTask.exists({ submissions: { $elemMatch: { volunteer: volunteer._id, proof: id } } }));
}

export const mediaRoutes = Router();

mediaRoutes.get('/:id/content', identify, validate({ params: idParam }), async (req, res) => {
  const media = await Media.findById(req.params.id);
  if (!media) throw notFound('File');
  const isPrivate = media.visibility === 'private';
  if (isPrivate) {
    const user = req.user;
    const asStaff = req.staffCleared
      && (hasAny(user, ...(PRIVATE_ACCESS[media.purpose] ?? [])) || (media.purpose === 'private-document' && String(media.uploadedBy) === String(user._id)));
    if (!user || !(asStaff || (await ownsFile(user, media)))) throw forbidden('You are not allowed to view this file');
  }
  let buffer = await storage.read(media);
  let type = media.mimeType;
  const width = Number(req.query.w);
  if (!isPrivate && media.resourceType === 'image' && [320, 640, 960, 1600].includes(width)) {
    buffer = await sharp(buffer).resize({ width, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
    type = 'image/webp';
  }
  res.set({
    'Content-Type': type,
    'Content-Disposition': `inline; filename="${media._id}.${type === 'image/webp' ? 'webp' : media.filename.split('.').pop()}"`,
    'Cache-Control': isPrivate ? 'private, no-store' : 'public, max-age=86400',
    'Cross-Origin-Resource-Policy': 'cross-origin',
    ...(isPrivate && { 'X-Robots-Tag': 'noindex' }),
  });
  // Byte ranges let browsers seek in videos.
  const range = req.range?.(buffer.length);
  res.set('Accept-Ranges', 'bytes');
  if (Array.isArray(range) && range.type === 'bytes') {
    const { start, end } = range[0];
    res.status(206).set('Content-Range', `bytes ${start}-${end}/${buffer.length}`);
    return res.send(buffer.subarray(start, end + 1));
  }
  return res.send(buffer);
});

export const meta = z.strictObject({ altText: optionalText(250), caption: optionalText(400), category: optionalText(80) });
const PURPOSE_PERMISSIONS = { 'private-document': ['library.manage', 'library.projects'], 'record-document': ['records.manage'] };
const canUsePurpose = (user, purpose) => !PURPOSE_PERMISSIONS[purpose] || hasAny(user, ...PURPOSE_PERMISSIONS[purpose]);
/** The picker lists public files, plus one private collection when explicitly asked for and permitted. */
function listScope(user, requested) {
  if (requested === 'private-document') {
    if (hasPermission(user, 'library.manage')) return { purpose: requested };
    // Project report managers only ever see the library files they uploaded themselves.
    if (hasPermission(user, 'library.projects')) return { purpose: requested, uploadedBy: user._id };
  }
  if (requested === 'record-document' && hasAny(user, 'records.view', 'records.manage')) return { purpose: requested };
  return { purpose: { $in: ['content', 'document'] } };
}

mediaRoutes.get('/', ...staff('media.upload', 'media.manage'), async (req, res) => {
  const filter = allOf(
    listScope(req.user, req.query.purpose),
    pickFilters(req.query, { resourceType: 'string', category: 'string' }), searchFilter(req.query.search, ['originalName', 'altText', 'caption']),
  );
  return paged(res, await paginate(Media, filter, parsePaging(req.query, { defaultLimit: 24 }), { sort: parseSort(req.query.sort, ['createdAt', 'originalName', 'fileSize']) }));
});

mediaRoutes.post('/', ...staff('media.upload', 'media.manage'), limiter({ limit: 200 }), manyFiles('files'), rejectUnsafeInput, async (req, res) => {
  const { purpose = 'content', ...details } = parse(meta.extend({ purpose: z.enum(LIBRARY).optional() }), req.body);
  if (!req.files?.length) throw badRequest('Choose at least one file');
  if (!canUsePurpose(req.user, purpose)) throw forbidden();
  // All files are checked before any is stored, so one bad file does not leave a partial batch.
  for (const file of req.files) await inspectFile(file, purpose);
  const saved = [];
  try {
    for (const file of req.files) saved.push(await createMedia(file, { purpose, uploadedBy: req.user._id, ...details, altText: details.altText || file.originalname.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ') }));
  } catch (error) {
    await Promise.all(saved.map(deleteMedia));
    throw error;
  }
  await audit(req, 'upload', 'media', saved[0]._id, { metadata: { count: saved.length, purpose } });
  return created(res, saved, `${saved.length} file(s) uploaded`);
});

async function editable(req) {
  const media = await Media.findById(req.params.id);
  if (!media || !LIBRARY.includes(media.purpose)) throw notFound('File');
  if (!canUsePurpose(req.user, media.purpose)) throw forbidden();
  if (!hasPermission(req.user, 'media.manage') && String(media.uploadedBy) !== String(req.user._id)) throw forbidden('You can only change files you uploaded');
  return media;
}
mediaRoutes.get('/:id/usage', ...staff('media.upload', 'media.manage'), validate({ params: idParam }), async (req, res) => {
  const media = await Media.findById(req.params.id);
  if (!media || !LIBRARY.includes(media.purpose)) throw notFound('File');
  if (!canUsePurpose(req.user, media.purpose)) throw forbidden();
  return ok(res, await findUsage(media._id));
});
mediaRoutes.patch('/:id', ...staff('media.upload', 'media.manage'), validate({ params: idParam, body: meta }), async (req, res) => {
  const media = await editable(req);
  media.set(req.body);
  await media.save();
  await audit(req, 'update', 'media', media._id, { after: req.body });
  return ok(res, media, 'File details saved');
});
mediaRoutes.post('/:id/replace', ...staff('media.upload', 'media.manage'), validate({ params: idParam }), singleFile('file'), async (req, res) => {
  const media = await editable(req);
  const info = await inspectFile(req.file, media.purpose);
  if (info.resourceType !== media.resourceType) throw badRequest(`Replace this file with another ${media.resourceType}`);
  const stored = await storage.save({ buffer: info.buffer, folder: info.rule.folder, extension: info.extension, resourceType: info.resourceType, visibility: info.rule.visibility });
  const old = media.toObject();
  media.set({ ...stored, ...info.dimensions, mimeType: info.mime, fileSize: info.buffer.length, originalName: req.file.originalname.slice(-120), filename: `${stored.publicId.split('/').pop().replace(/\.[^.]+$/, '')}.${info.extension}`, isSample: false });
  try { await media.save(); } catch (error) {
    await storage.remove({ ...stored, resourceType: info.resourceType, visibility: info.rule.visibility });
    throw error;
  }
  await storage.remove(old).catch(() => {});
  const { LibraryDocument } = await import('../models/index.js');
  await LibraryDocument.updateMany({ file: media._id }, { fileType: media.mimeType, fileSize: media.fileSize });
  await audit(req, 'replace', 'media', media._id);
  return ok(res, media, 'File replaced everywhere it is used');
});
mediaRoutes.delete('/:id', ...staff('media.upload', 'media.manage'), validate({ params: idParam }), async (req, res) => {
  const media = await editable(req);
  await assertUnused(media._id);
  await deleteMedia(media);
  await audit(req, 'delete', 'media', media._id, { before: { name: media.originalName } });
  return ok(res, {}, 'File deleted');
});
