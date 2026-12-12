import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { randomToken } from '../utils/crypto.js';
import { logger } from '../utils/logger.js';

if (env.storageDriver === 'cloudinary') {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

/**
 * Turns Cloudinary's own error into something an administrator can act on.
 * The detail is safe to show because only signed-in staff can upload.
 */
export function storageError(error) {
  const detail = String(error?.message ?? '').replace(/\s+/g, ' ').slice(0, 200);
  logger.warn('Storage upload failed', { httpCode: error?.http_code, detail });
  const tooLarge = /file size too large|too large|maximum is/i.exec(detail) || error?.http_code === 413;
  if (tooLarge) {
    const max = /maximum is (\d+)/i.exec(detail)?.[1];
    const size = max ? ` (${Math.round(Number(max) / 1048576)} MB)` : '';
    return new ApiError(413, `The file storage plan does not accept a file this large${size}. Make the file smaller, or move to a storage plan with a higher file limit.`);
  }
  if (error?.http_code === 401 || /invalid (api|signature|cloud)|unknown api key|must supply/i.test(detail)) {
    return new ApiError(502, 'The file storage login details are wrong. Check the three CLOUDINARY_ values on the server.');
  }
  return new ApiError(502, `The file storage service rejected the upload${detail ? `: ${detail}` : ''}`);
}

const localRoot = () => path.resolve(env.UPLOAD_DIR);
function localPath(publicId) {
  const full = path.resolve(localRoot(), publicId);
  if (!full.startsWith(localRoot() + path.sep)) throw new ApiError(400, 'Invalid file path');
  return full;
}

const drivers = {
  local: {
    async save({ buffer, folder, extension }) {
      const publicId = `${folder}/${randomToken(18)}.${extension}`;
      const target = localPath(publicId);
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, buffer, { flag: 'wx' });
      return { publicId, secureUrl: '' };
    },
    async remove({ publicId }) { await rm(localPath(publicId), { force: true }); },
    async read({ publicId }) {
      try { return await readFile(localPath(publicId)); } catch { throw new ApiError(404, 'The file is missing from storage'); }
    },
  },
  cloudinary: {
    save({ buffer, folder, extension, resourceType, visibility }) {
      // Raw files keep their extension inside the public id; images and videos do not.
      const name = randomToken(18) + (resourceType === 'raw' ? `.${extension}` : '');
      return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: `${env.CLOUDINARY_FOLDER}/${folder}`,
            public_id: name,
            resource_type: resourceType,
            type: visibility === 'private' ? 'authenticated' : 'upload',
          },
          (error, result) => {
            if (error) return reject(storageError(error));
            return resolve({ publicId: result.public_id, secureUrl: visibility === 'private' ? '' : result.secure_url, version: result.version, width: result.width, height: result.height });
          },
        );
        Readable.from(buffer).pipe(stream);
      });
    },
    async remove({ publicId, resourceType, visibility }) {
      await cloudinary.uploader.destroy(publicId, { resource_type: resourceType, type: visibility === 'private' ? 'authenticated' : 'upload', invalidate: true });
    },
    async read(media) {
      const url = media.secureUrl || cloudinary.url(media.publicId, {
        resource_type: media.resourceType,
        type: 'authenticated',
        sign_url: true,
        secure: true,
        version: media.version,
        ...(media.resourceType !== 'raw' && { format: media.filename.split('.').pop() }),
      });
      const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
      if (!response.ok) {
        // Cloudinary says why in a header; for PDFs the usual cause is its "PDF and ZIP delivery" security setting.
        const reason = response.headers.get('x-cld-error') || '';
        logger.warn('Stored file could not be retrieved', { status: response.status, reason, resourceType: media.resourceType, visibility: media.visibility });
        throw new ApiError(502, `The file could not be retrieved from storage (HTTP ${response.status})`);
      }
      return Buffer.from(await response.arrayBuffer());
    },
  },
};

export const storage = {
  driver: env.storageDriver,
  save: async (file) => ({ provider: env.storageDriver, ...(await drivers[env.storageDriver].save(file)) }),
  remove: (media) => drivers[media.provider].remove(media),
  read: (media) => drivers[media.provider].read(media),
};
