import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User, Session } from '../models/index.js';
import { hasAny } from '../config/permissions.js';
import { forbidden, unauthorized } from '../utils/ApiError.js';
import { getSetting } from '../services/settings.js';

async function resolveUser(req) {
  const header = req.get('authorization') ?? '';
  if (!header.startsWith('Bearer ')) return null;
  let claims;
  try {
    claims = jwt.verify(header.slice(7), env.JWT_ACCESS_SECRET, { algorithms: ['HS256'], audience: 'access' });
  } catch (error) {
    throw unauthorized(error.name === 'TokenExpiredError' ? 'Session expired' : 'Invalid session', 'TOKEN_INVALID');
  }
  // The session and account are re-read so that logout, deactivation and role changes apply immediately.
  const [user, live] = await Promise.all([
    User.findById(claims.sub).populate('role'),
    Session.exists({ family: claims.sid, user: claims.sub, revokedAt: null, expiresAt: { $gt: new Date() } }),
  ]);
  if (!user || user.status !== 'active' || !live) throw unauthorized('Session is no longer valid', 'SESSION_ENDED');
  req.sessionFamily = claims.sid;
  return user;
}

export async function authenticate(req, _res, next) {
  req.user = await resolveUser(req);
  if (!req.user) throw unauthorized();
  next();
}

export async function optionalAuth(req, _res, next) {
  try { req.user = await resolveUser(req); } catch { req.user = null; }
  next();
}

/** Why a signed-in account may not yet use staff privileges, or null when it may. */
async function staffBarrier(user) {
  if (user?.userType !== 'staff' || !user.role) return forbidden('Administrator access is required');
  if (user.mustChangePassword) return forbidden('Change your temporary password to continue', 'PASSWORD_CHANGE_REQUIRED');
  const security = await getSetting('security');
  if (security.requireStaff2FA && !user.twoFactorEnabled) return forbidden('Set up two-factor authentication to continue', 'TWO_FACTOR_REQUIRED');
  return null;
}

/**
 * For file downloads that are open to some visitors. A request without a token continues anonymously,
 * an expired token is reported (so the browser can refresh it), and `req.staffCleared` says whether
 * staff permissions may be relied upon.
 */
export async function identify(req, _res, next) {
  req.user = await resolveUser(req);
  req.staffCleared = Boolean(req.user) && !(await staffBarrier(req.user));
  next();
}

/** Staff gate: blocks volunteers and enforces pending password changes and mandatory 2FA. */
export async function requireStaff(req, _res, next) {
  const barrier = await staffBarrier(req.user);
  if (barrier) throw barrier;
  next();
}

/** Requires at least one of the listed permissions. */
export const permit = (...permissions) => Object.assign((req, _res, next) => {
  if (!hasAny(req.user, ...permissions)) throw forbidden();
  next();
}, { doc: { permissions } });

// `doc` tags are read only by scripts/generate-api-docs.js.
authenticate.doc = { access: 'signed-in' };
requireStaff.doc = { access: 'staff' };
optionalAuth.doc = { access: 'optional' };
identify.doc = { access: 'optional' };

export const staff = (...permissions) => [authenticate, requireStaff, ...(permissions.length ? [permit(...permissions)] : [])];
