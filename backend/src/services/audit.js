import { AuditLog } from '../models/index.js';
import { logger } from '../utils/logger.js';

const SECRET = /pass(word)?|secret|token|otp|code|recovery|panEncrypted|apiKey|accountNumber/i;

export function redact(value, depth = 0) {
  if (value === null || value === undefined || depth > 5) return value;
  if (value instanceof Date) return value;
  if (Array.isArray(value)) return value.slice(0, 50).map((v) => redact(v, depth + 1));
  if (typeof value === 'object') {
    const plain = typeof value.toHexString === 'function' ? value.toHexString() : typeof value.toJSON === 'function' ? value.toJSON() : value;
    if (typeof plain !== 'object') return plain;
    return Object.fromEntries(Object.entries(plain).map(([k, v]) => [k, SECRET.test(k) ? '[redacted]' : redact(v, depth + 1)]));
  }
  return typeof value === 'string' && value.length > 500 ? `${value.slice(0, 500)}…` : value;
}

export async function audit(req, action, resource, resourceId, { before, after, metadata, actor } = {}) {
  const who = actor ?? req?.user;
  try {
    await AuditLog.create({
      actor: who?._id ?? null,
      actorName: who ? `${who.name} <${who.email}>` : 'Public / system',
      action,
      resource,
      resourceId: resourceId ? String(resourceId) : '',
      ip: req?.ip,
      before: redact(before),
      after: redact(after),
      metadata: redact(metadata),
    });
  } catch (error) {
    // An audit failure is loud in the logs but must not undo an operation that already happened.
    logger.error('Audit write failed', { action, resource, error: error.message });
  }
}
