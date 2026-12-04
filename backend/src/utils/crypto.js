import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { env } from '../config/env.js';

const key = () => createHash('sha256').update(env.DATA_ENCRYPTION_KEY).digest();

export const randomToken = (bytes = 32) => randomBytes(bytes).toString('base64url');
export const sha256 = (value) => createHash('sha256').update(value).digest('hex');

export function encrypt(plain) {
  if (!plain) return '';
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  const body = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), body].map((b) => b.toString('base64url')).join('.');
}

export function decrypt(payload) {
  if (!payload) return '';
  const [iv, tag, body] = payload.split('.').map((p) => Buffer.from(p, 'base64url'));
  const decipher = createDecipheriv('aes-256-gcm', key(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(body), decipher.final()]).toString('utf8');
}

const mac = (value) => createHmac('sha256', key()).update(value).digest('base64url');

/** Short-lived signed token bound to one purpose and subject, for download and unsubscribe links. */
export function signLink(purpose, subject, ttlSeconds) {
  const expires = Math.floor(Date.now() / 1000) + ttlSeconds;
  return `${expires}.${mac(`${purpose}:${subject}:${expires}`)}`;
}
export function checkLink(purpose, subject, token) {
  const [expires, signature] = String(token ?? '').split('.');
  if (!signature || Number(expires) < Date.now() / 1000) return false;
  const expected = Buffer.from(mac(`${purpose}:${subject}:${expires}`));
  const actual = Buffer.from(signature);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
