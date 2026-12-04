import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { env } from '../config/env.js';
import { badRequest, forbidden } from '../utils/ApiError.js';

function assertSafeKeys(value, depth = 0) {
  if (depth > 12) throw badRequest('Request is nested too deeply');
  if (!value || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    if (key.startsWith('$') || key.includes('.') || key === '__proto__' || key === 'constructor' || key === 'prototype') {
      throw badRequest('Request contains a field name that is not allowed');
    }
    assertSafeKeys(child, depth + 1);
  }
}

/** Lightweight performance monitoring: logs any request slower than the configured threshold. */
export function slowRequests(thresholdMs, log) {
  return (req, res, next) => {
    const started = performance.now();
    res.on('finish', () => {
      const ms = Math.round(performance.now() - started);
      if (thresholdMs && ms >= thresholdMs) log.warn('Slow request', { method: req.method, path: req.originalUrl.split('?')[0], status: res.statusCode, ms });
    });
    next();
  };
}

/** Rejects MongoDB operators and prototype keys anywhere in a request. */
export function rejectUnsafeInput(req, _res, next) {
  assertSafeKeys(req.body);
  assertSafeKeys(req.query);
  next();
}

/** Browsers send Origin on cross-site writes; anything outside the allowlist is refused (CSRF defence). */
export function checkOrigin(req, _res, next) {
  const origin = req.get('origin');
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && origin && !env.origins.includes(origin)) {
    throw forbidden('Request origin is not allowed', 'BAD_ORIGIN');
  }
  next();
}

/** Cookie-authenticated endpoints also need a header that a cross-site form cannot set. */
export function requireCsrfHeader(req, _res, next) {
  if (req.get('x-requested-with') !== 'XMLHttpRequest') throw forbidden('Missing request verification header', 'CSRF');
  next();
}
requireCsrfHeader.doc = { csrf: true };

export function limiter({ windowMinutes = 15, limit, message = 'Too many requests. Please try again later.', byEmail = false, skipSuccess = false }) {
  const handlerFn = rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skipSuccessfulRequests: skipSuccess,
    skip: () => !env.RATE_LIMIT_ENABLED,
    keyGenerator: (req) => `${ipKeyGenerator(req.ip)}${byEmail ? `:${String(req.body?.email ?? '').toLowerCase()}` : ''}`,
    handler: (_req, res) => res.status(429).json({ success: false, message }),
  });
  return Object.assign(handlerFn, { doc: { rate: `${limit} per ${windowMinutes} min${byEmail ? ' per IP and email' : ''}${skipSuccess ? ' (failures only)' : ''}` } });
}
