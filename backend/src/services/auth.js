import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Secret, TOTP } from 'otpauth';
import { env } from '../config/env.js';
import { AuthToken, Session, User, Role } from '../models/index.js';
import { decrypt, randomToken, sha256 } from '../utils/crypto.js';
import { badRequest, unauthorized } from '../utils/ApiError.js';
import { SUPER_ADMIN, DEFAULT_ROLES } from '../config/permissions.js';

const COST = env.isTest ? 4 : 12;
export const REFRESH_COOKIE = 'ngo_refresh';
const REUSE_GRACE_MS = 10000;

export const hashPassword = (plain) => bcrypt.hash(plain, COST);
const DUMMY_HASH = bcrypt.hashSync('timing-equaliser-password', COST);
export const checkPassword = (plain, hash) => bcrypt.compare(String(plain ?? ''), hash || DUMMY_HASH);

const cookieOptions = () => ({
  httpOnly: true,
  secure: env.cookieSecure || env.COOKIE_SAMESITE === 'none',
  sameSite: env.COOKIE_SAMESITE,
  path: '/api/v1/auth',
  ...(env.COOKIE_DOMAIN && { domain: env.COOKIE_DOMAIN }),
});

const accessToken = (userId, family) =>
  jwt.sign({ sid: family }, env.JWT_ACCESS_SECRET, { algorithm: 'HS256', subject: String(userId), audience: 'access', expiresIn: env.ACCESS_TOKEN_EXPIRES_IN });

export const publicUser = (user) => ({
  ...user.toJSON(),
  role: user.role ? { _id: user.role._id, key: user.role.key, name: user.role.name } : null,
  permissions: user.role?.permissions ?? [],
});

export async function startSession(req, res, user, family = randomToken(16), expiresAt) {
  const token = randomToken(48);
  const expiry = expiresAt ?? new Date(Date.now() + env.refreshDays * 86400000);
  await Session.create({
    user: user._id, family, expiresAt: expiry, ip: req.ip, userAgent: String(req.get('user-agent') ?? '').slice(0, 300),
    tokenHash: sha256(`${env.JWT_REFRESH_SECRET}:${token}`),
  });
  res.cookie(REFRESH_COOKIE, token, { ...cookieOptions(), expires: expiry });
  return { accessToken: accessToken(user._id, family), user: publicUser(user) };
}

export const clearSessionCookie = (res) => res.clearCookie(REFRESH_COOKIE, cookieOptions());

/** Rotates the refresh token. Replaying an already-rotated token ends the whole session family. */
export async function refreshSession(req, res) {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (!token) throw unauthorized('Not signed in', 'NO_SESSION');
  const tokenHash = sha256(`${env.JWT_REFRESH_SECRET}:${token}`);
  const current = await Session.findOneAndUpdate(
    { tokenHash, revokedAt: null, rotatedAt: null, expiresAt: { $gt: new Date() } },
    { rotatedAt: new Date() },
  );
  const record = current ?? (await Session.findOne({ tokenHash }));
  const fail = () => { clearSessionCookie(res); throw unauthorized('Session is no longer valid', 'SESSION_ENDED'); };
  if (!record || record.revokedAt || record.expiresAt <= new Date()) fail();
  const user = await User.findById(record.user).populate('role');
  if (!user || user.status !== 'active') fail();
  if (current) return startSession(req, res, user, record.family, record.expiresAt);
  // Two tabs refreshing at once is normal; the newer cookie is already in the browser.
  if (Date.now() - record.rotatedAt.getTime() < REUSE_GRACE_MS) return { accessToken: accessToken(user._id, record.family), user: publicUser(user) };
  await endSessions(user._id, { family: record.family });
  return fail();
}

export async function endSessions(userId, { family, exceptFamily } = {}) {
  await Session.updateMany(
    { user: userId, revokedAt: null, ...(family && { family }), ...(exceptFamily && { family: { $ne: exceptFamily } }) },
    { revokedAt: new Date() },
  );
}

export async function createAuthToken(userId, type, minutes) {
  const token = randomToken(32);
  await AuthToken.deleteMany({ user: userId, type });
  await AuthToken.create({ user: userId, type, tokenHash: sha256(token), expiresAt: new Date(Date.now() + minutes * 60000) });
  return token;
}

export async function consumeAuthToken(token, type) {
  const record = await AuthToken.findOneAndUpdate(
    { tokenHash: sha256(String(token)), type, usedAt: null, expiresAt: { $gt: new Date() } },
    { usedAt: new Date() },
  );
  if (!record) throw badRequest('This link is invalid or has expired. Please request a new one.');
  return record.user;
}

export const totpFor = (secret, label) => new TOTP({ issuer: 'NGO Admin', label, secret: Secret.fromBase32(secret), digits: 6, period: 30 });

/** Verifies a TOTP code once; the same 30-second step can never be replayed. */
export async function verifyTotp(user, code) {
  const secret = decrypt(user.twoFactorSecret);
  if (!secret || !/^\d{6}$/.test(String(code))) return false;
  const delta = totpFor(secret, user.email).validate({ token: String(code), window: 1 });
  if (delta === null) return false;
  const step = Math.floor(Date.now() / 30000) + delta;
  const claimed = await User.updateOne(
    { _id: user._id, $or: [{ twoFactorLastStep: null }, { twoFactorLastStep: { $lt: step } }] },
    { twoFactorLastStep: step },
  );
  return claimed.modifiedCount === 1;
}

export async function useRecoveryCode(user, code) {
  const hash = sha256(String(code).trim().toUpperCase());
  const result = await User.updateOne({ _id: user._id, recoveryCodes: hash }, { $pull: { recoveryCodes: hash } });
  return result.modifiedCount === 1;
}

export function newRecoveryCodes() {
  const codes = Array.from({ length: 8 }, () => randomToken(8).replace(/[-_]/g, 'X').slice(0, 10).toUpperCase());
  return { codes, hashes: codes.map(sha256) };
}

/** Creates missing system roles. Existing customised permissions are left alone. */
export async function ensureRoles() {
  for (const role of DEFAULT_ROLES) {
    await Role.updateOne({ key: role.key }, { $setOnInsert: { ...role, isSystem: true } }, { upsert: true });
  }
  await Role.updateOne({ key: SUPER_ADMIN }, { permissions: ['*'] });
  return Role.find();
}

export async function createSuperAdmin({ name, email, password, mustChangePassword = false }) {
  await ensureRoles();
  const role = await Role.findOne({ key: SUPER_ADMIN });
  return User.create({
    name, email, userType: 'staff', role: role._id, passwordHash: await hashPassword(password),
    isEmailVerified: true, mustChangePassword,
  });
}
