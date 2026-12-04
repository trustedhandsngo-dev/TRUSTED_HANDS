import multer from 'multer';
import { MAX_UPLOAD_BYTES } from '../services/media.js';

const memory = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 12, fields: 40, fieldSize: 100 * 1024 },
});
const tagged = (handler, files) => Object.assign(handler, { doc: { files } });
export const singleFile = (name) => tagged(memory.single(name), `\`${name}\``);
export const manyFiles = (name, max = 12) => tagged(memory.array(name, max), `\`${name}\` (up to ${max})`);
export const namedFiles = (...names) => tagged(memory.fields(names.map((name) => ({ name, maxCount: 1 }))), names.map((n) => `\`${n}\``).join(', '));
