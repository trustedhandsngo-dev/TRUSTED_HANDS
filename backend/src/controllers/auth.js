import jwt from 'jsonwebtoken';
import QRCode from 'qrcode';
import { Secret } from 'otpauth';
import { env } from '../config/env.js';
import { User, Role, Session } from '../models/index.js';
import * as auth from '../services/auth.js';
import { audit } from '../services/audit.js';
import { sendEmail, siteUrl } from '../services/email.js';
import { getSetting } from '../services/settings.js';
import { encrypt, decrypt, sha256 } from '../utils/crypto.js';
import { ApiError, badRequest, forbidden, notFound, unauthorized, conflict } from '../utils/ApiError.js';
import { ok, created } from '../utils/respond.js';
import { SUPER_ADMIN } from '../config/permissions.js';

const invalidLogin = () => unauthorized('Invalid email or password', 'BAD_CREDENTIALS');
const withSecrets = (query) => query.select('+passwordHash +failedLogins +lockedUntil +twoFactorSecret +twoFactorPendingSecret +recoveryCodes').populate('role');

async function registerFailure(user) {
  const { maxFailedLogins, lockMinutes } = await getSetting('security');
  const updated = await User.findByIdAndUpdate(user._id, { $inc: { failedLogins: 1 } }, { returnDocument: 'after' }).select('+failedLogins');
  if (updated.failedLogins >= maxFailedLogins) {
    await User.updateOne({ _id: user._id }, { failedLogins: 0, lockedUntil: new Date(Date.now() + lockMinutes * 60000) });
  }
}

async function completeLogin(req, res, user) {
  await User.updateOne({ _id: user._id }, { lastLoginAt: new Date(), failedLogins: 0, $unset: { lockedUntil: 1 } });
  const session = await auth.startSession(req, res, user);
  if (user.userType === 'staff') await audit(req, 'login', 'auth', user._id, { actor: user });
  const security = await getSetting('security');
  return ok(res, { ...session, mustEnrollTwoFactor: user.userType === 'staff' && security.requireStaff2FA && !user.twoFactorEnabled }, 'Signed in');
}

export async function login(req, res) {
  const { email, password, portal } = req.body;
  const user = await withSecrets(User.findOne({ email }));
  if (user?.lockedUntil > new Date()) throw new ApiError(429, 'Too many failed attempts. Try again later or reset your password.');
  const matches = await auth.checkPassword(password, user?.passwordHash);
  if (!user || !matches) {
    if (user) await registerFailure(user);
    throw invalidLogin();
  }
  if (user.userType !== (portal === 'admin' ? 'staff' : 'volunteer')) throw invalidLogin();
  if (user.status !== 'active') throw forbidden('This account is inactive. Contact the organisation.');
  if (user.twoFactorEnabled) {
    const challenge = jwt.sign({}, env.JWT_ACCESS_SECRET, { subject: String(user._id), audience: 'two-factor', expiresIn: '5m' });
    return ok(res, { twoFactorRequired: true, challenge }, 'Enter your authentication code');
  }
  return completeLogin(req, res, user);
}

export async function verifyTwoFactor(req, res) {
  const { challenge, code } = req.body;
  let claims;
  try { claims = jwt.verify(challenge, env.JWT_ACCESS_SECRET, { audience: 'two-factor', algorithms: ['HS256'] }); } catch { throw unauthorized('Sign in again', 'CHALLENGE_EXPIRED'); }
  const user = await withSecrets(User.findById(claims.sub));
  if (!user || user.status !== 'active') throw invalidLogin();
  if (user.lockedUntil > new Date()) throw new ApiError(429, 'Too many failed attempts. Try again later.');
  const accepted = (await auth.verifyTotp(user, code)) || (await auth.useRecoveryCode(user, code));
  if (!accepted) {
    await registerFailure(user);
    throw unauthorized('That code is not valid', 'BAD_CODE');
  }
  return completeLogin(req, res, user);
}

export async function refresh(req, res) {
  return ok(res, await auth.refreshSession(req, res), 'Session refreshed');
}

export async function logout(req, res) {
  const token = req.cookies?.[auth.REFRESH_COOKIE];
  if (token) {
    const record = await Session.findOne({ tokenHash: sha256(`${env.JWT_REFRESH_SECRET}:${token}`) });
    if (record) await auth.endSessions(record.user, { family: record.family });
  }
  auth.clearSessionCookie(res);
  return ok(res, {}, 'Signed out');
}

export async function logoutAll(req, res) {
  await auth.endSessions(req.user._id);
  auth.clearSessionCookie(res);
  return ok(res, {}, 'Signed out on all devices');
}

export const me = (req, res) => ok(res, { user: auth.publicUser(req.user) });

export async function updateMe(req, res) {
  req.user.set(req.body);
  await req.user.save();
  return ok(res, { user: auth.publicUser(req.user) }, 'Profile updated');
}

export async function changePassword(req, res) {
  const user = await withSecrets(User.findById(req.user._id));
  if (!(await auth.checkPassword(req.body.currentPassword, user.passwordHash))) throw badRequest('Your current password is incorrect');
  if (req.body.currentPassword === req.body.password) throw badRequest('Choose a password you have not just used');
  user.passwordHash = await auth.hashPassword(req.body.password);
  user.passwordChangedAt = new Date();
  user.mustChangePassword = false;
  await user.save();
  await auth.endSessions(user._id, { exceptFamily: req.sessionFamily });
  await audit(req, 'password-changed', 'user', user._id);
  return ok(res, { user: auth.publicUser(user) }, 'Password changed. Other devices were signed out.');
}

export async function forgotPassword(req, res) {
  const user = await User.findOne({ email: req.body.email, status: 'active' });
  if (user) {
    const token = await auth.createAuthToken(user._id, 'reset-password', 30);
    // Not awaited, so response timing does not reveal whether the account exists.
    sendEmail('reset-password', user.email, { name: user.name, url: siteUrl(`/reset-password?token=${token}`) });
  }
  return ok(res, {}, 'If an account exists for that email, a reset link is on its way.');
}

export async function resetPassword(req, res) {
  const userId = await auth.consumeAuthToken(req.body.token, 'reset-password');
  const user = await User.findById(userId);
  if (!user) throw badRequest('This link is invalid');
  user.passwordHash = await auth.hashPassword(req.body.password);
  user.passwordChangedAt = new Date();
  user.mustChangePassword = false;
  user.isEmailVerified = true;
  await user.save();
  await User.updateOne({ _id: user._id }, { failedLogins: 0, $unset: { lockedUntil: 1 } });
  await auth.endSessions(user._id);
  await audit(req, 'password-reset', 'user', user._id, { actor: user });
  return ok(res, { portal: user.userType === 'staff' ? 'admin' : 'volunteer' }, 'Password updated. You can sign in now.');
}

export async function verifyEmail(req, res) {
  const userId = await auth.consumeAuthToken(req.body.token, 'verify-email');
  await User.updateOne({ _id: userId }, { isEmailVerified: true });
  return ok(res, {}, 'Email confirmed');
}

export async function sendVerification(user) {
  const token = await auth.createAuthToken(user._id, 'verify-email', 24 * 60);
  return sendEmail('verify-email', user.email, { name: user.name, url: siteUrl(`/verify-email?token=${token}`) });
}

export async function resendVerification(req, res) {
  if (req.user.isEmailVerified) return ok(res, {}, 'Your email is already confirmed');
  const result = await sendVerification(req.user);
  return ok(res, { delivery: result.status }, result.status === 'sent' ? 'Confirmation email sent' : 'Confirmation email could not be delivered. Contact the organisation.');
}

export async function setupTwoFactor(req, res) {
  const user = await withSecrets(User.findById(req.user._id));
  if (!(await auth.checkPassword(req.body.password, user.passwordHash))) throw badRequest('Your password is incorrect');
  if (user.twoFactorEnabled) throw conflict('Two-factor authentication is already on');
  const secret = new Secret({ size: 20 }).base32;
  user.twoFactorPendingSecret = encrypt(secret);
  await user.save();
  const uri = auth.totpFor(secret, user.email).toString();
  return ok(res, { secret, uri, qr: await QRCode.toDataURL(uri, { margin: 1, width: 240 }) }, 'Scan the code with an authenticator app');
}

export async function enableTwoFactor(req, res) {
  const user = await withSecrets(User.findById(req.user._id));
  const secret = decrypt(user.twoFactorPendingSecret);
  if (!secret || auth.totpFor(secret, user.email).validate({ token: String(req.body.code), window: 1 }) === null) throw badRequest('That code is not valid. Check your device time and try again.');
  const { codes, hashes } = auth.newRecoveryCodes();
  user.twoFactorSecret = user.twoFactorPendingSecret;
  user.twoFactorPendingSecret = undefined;
  user.twoFactorEnabled = true;
  user.recoveryCodes = hashes;
  await user.save();
  await auth.endSessions(user._id, { exceptFamily: req.sessionFamily });
  await audit(req, '2fa-enabled', 'user', user._id);
  return ok(res, { recoveryCodes: codes, user: auth.publicUser(user) }, 'Two-factor authentication is on. Store your recovery codes safely.');
}

async function confirmFactor(req) {
  const user = await withSecrets(User.findById(req.user._id));
  if (!user.twoFactorEnabled) throw badRequest('Two-factor authentication is not on');
  const valid = (await auth.checkPassword(req.body.password, user.passwordHash))
    && ((await auth.verifyTotp(user, req.body.code)) || (await auth.useRecoveryCode(user, req.body.code)));
  if (!valid) throw badRequest('Password or code is incorrect');
  return User.findById(user._id).populate('role');
}

export async function disableTwoFactor(req, res) {
  const user = await confirmFactor(req);
  const security = await getSetting('security');
  if (user.userType === 'staff' && security.requireStaff2FA) throw forbidden('Two-factor authentication is required for administrators');
  await User.updateOne({ _id: user._id }, { twoFactorEnabled: false, $unset: { twoFactorSecret: 1, recoveryCodes: 1, twoFactorLastStep: 1 } });
  user.twoFactorEnabled = false;
  await audit(req, '2fa-disabled', 'user', user._id);
  return ok(res, { user: auth.publicUser(user) }, 'Two-factor authentication is off');
}

export async function regenerateRecoveryCodes(req, res) {
  const user = await confirmFactor(req);
  const { codes, hashes } = auth.newRecoveryCodes();
  await User.updateOne({ _id: user._id }, { recoveryCodes: hashes });
  await audit(req, '2fa-recovery-regenerated', 'user', user._id);
  return ok(res, { recoveryCodes: codes }, 'New recovery codes created');
}

export async function listSessions(req, res) {
  const rows = await Session.find({ user: req.user._id, revokedAt: null, rotatedAt: null, expiresAt: { $gt: new Date() } }).sort('-createdAt').limit(50);
  return ok(res, rows.map((s) => ({ id: s._id, ip: s.ip, userAgent: s.userAgent, lastActive: s.createdAt, current: s.family === req.sessionFamily })));
}

export async function revokeSession(req, res) {
  const session = await Session.findOne({ _id: req.params.id, user: req.user._id });
  if (!session) throw notFound('Session');
  await auth.endSessions(req.user._id, { family: session.family });
  return ok(res, {}, 'Session ended');
}

/** One-time creation of the first Super Admin, guarded by ADMIN_SETUP_SECRET. */
export async function setupFirstAdmin(req, res) {
  if (env.ADMIN_SETUP_SECRET.length < 16) throw forbidden('Web setup is disabled. Use the create-admin script.');
  const supplied = sha256(req.body.setupSecret);
  if (supplied !== sha256(env.ADMIN_SETUP_SECRET)) throw forbidden('The setup secret is incorrect');
  await auth.ensureRoles();
  const role = await Role.findOne({ key: SUPER_ADMIN });
  if (await User.exists({ role: role._id })) throw conflict('Setup has already been completed');
  const user = await auth.createSuperAdmin(req.body);
  await audit(req, 'first-admin-created', 'user', user._id, { actor: user });
  return created(res, {}, 'Super Admin created. Remove ADMIN_SETUP_SECRET, then sign in.');
}

export async function setupStatus(_req, res) {
  const role = await Role.findOne({ key: SUPER_ADMIN });
  const complete = Boolean(role && (await User.exists({ role: role._id })));
  return ok(res, { needsSetup: !complete, webSetupEnabled: !complete && env.ADMIN_SETUP_SECRET.length >= 16 });
}
