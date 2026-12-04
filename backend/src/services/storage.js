import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { randomToken } from '../utils/crypto.js';

if (env.storageDriver === 'cloudinary') {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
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
            if (error) return reject(new ApiError(502, 'The file storage service rejected the upload'));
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
      if (!response.ok) throw new ApiError(502, 'The file could not be retrieved from storage');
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
