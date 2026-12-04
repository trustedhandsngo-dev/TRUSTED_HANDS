import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { TOTP, Secret } from 'otpauth';
import { AuditLog, EmailLog, Session, User } from '../src/models/index.js';
import { PASSWORD, api, createAccount, signIn, startDatabase, stopDatabase, v1 } from './helpers.js';

beforeAll(startDatabase);
afterAll(stopDatabase);

const XHR = ['X-Requested-With', 'XMLHttpRequest'];
const login = (email, password = PASSWORD, portal = 'admin') => api().post(v1('/auth/login')).send({ email, password, portal });
const cookieOf = (res) => res.headers['set-cookie'].find((c) => c.startsWith('ngo_refresh=')).split(';')[0];
const tokenFromMail = async (to, template) => {
  const mail = await EmailLog.findOne({ to, template }).sort('-createdAt');
  return /token=([A-Za-z0-9_-]+)/.exec(mail.html)[1];
};

describe('first administrator setup', () => {
  const body = { name: 'First Admin', email: 'first@example.org', password: PASSWORD };

  it('is required before any Super Admin exists', async () => {
    const res = await api().get(v1('/auth/setup-status')).expect(200);
    expect(res.body.data).toEqual({ needsSetup: true, webSetupEnabled: true });
  });
  it('rejects a wrong setup secret', async () => {
    await api().post(v1('/auth/setup')).send({ ...body, setupSecret: 'wrong-secret-value' }).expect(403);
    expect(await User.countDocuments()).toBe(0);
  });
  it('rejects a weak password', async () => {
    const res = await api().post(v1('/auth/setup')).send({ ...body, password: 'password', setupSecret: process.env.ADMIN_SETUP_SECRET }).expect(400);
    expect(res.body.errors[0].field).toBe('password');
  });
  it('creates the Super Admin once only', async () => {
    await api().post(v1('/auth/setup')).send({ ...body, setupSecret: process.env.ADMIN_SETUP_SECRET }).expect(201);
    await api().post(v1('/auth/setup')).send({ ...body, email: 'second@example.org', setupSecret: process.env.ADMIN_SETUP_SECRET }).expect(409);
    const res = await login(body.email).expect(200);
    expect(res.body.data.user.permissions).toEqual(['*']);
    expect(res.body.data.user).not.toHaveProperty('passwordHash');
  });
});

describe('sign in', () => {
  it('sets an HttpOnly refresh cookie scoped to the auth routes', async () => {
    const user = await createAccount({ role: 'hr' });
    const res = await login(user.email).expect(200);
    const cookie = res.headers['set-cookie'][0];
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/Path=\/api\/v1\/auth/);
    expect(cookie).toMatch(/SameSite=Lax/);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(await AuditLog.exists({ actor: user._id, action: 'login' })).toBeTruthy();
  });

  it('gives the same answer for an unknown email and a wrong password', async () => {
    const user = await createAccount({ role: 'hr' });
    const a = await login(user.email, 'Wrong-password-1').expect(401);
    const b = await login('nobody@example.org', 'Wrong-password-1').expect(401);
    expect(a.body.message).toBe(b.body.message);
  });

  it('keeps volunteers out of the admin portal and staff out of the volunteer portal', async () => {
    const volunteer = await createAccount();
    const admin = await createAccount({ role: 'hr' });
    await login(volunteer.email, PASSWORD, 'admin').expect(401);
    await login(admin.email, PASSWORD, 'volunteer').expect(401);
  });

  it('refuses inactive accounts', async () => {
    const user = await createAccount({ role: 'hr', status: 'inactive' });
    await login(user.email).expect(403);
  });

  it('locks the account after repeated failures', async () => {
    const user = await createAccount({ role: 'hr' });
    for (let i = 0; i < 5; i += 1) await login(user.email, 'Wrong-password-1').expect(401);
    await login(user.email).expect(429);
  });

  it('rejects operator injection in credentials', async () => {
    const res = await api().post(v1('/auth/login')).send({ email: { $ne: null }, password: { $ne: null }, portal: 'admin' });
    expect(res.status).toBe(400);
  });
});

describe('sessions', () => {
  it('requires the request verification header to refresh', async () => {
    const user = await createAccount({ role: 'hr' });
    const res = await login(user.email);
    await api().post(v1('/auth/refresh')).set('Cookie', cookieOf(res)).expect(403);
    await api().post(v1('/auth/refresh')).set('Cookie', cookieOf(res)).set(...XHR).expect(200);
  });

  it('rotates the refresh token and ends the family when an old token is replayed', async () => {
    const user = await createAccount({ role: 'hr' });
    const first = await login(user.email);
    const second = await api().post(v1('/auth/refresh')).set('Cookie', cookieOf(first)).set(...XHR).expect(200);
    expect(cookieOf(second)).not.toBe(cookieOf(first));
    // Move the rotation outside the short window allowed for two tabs refreshing together.
    await Session.updateMany({ user: user._id, rotatedAt: { $ne: null } }, { rotatedAt: new Date(Date.now() - 60000) });
    await api().post(v1('/auth/refresh')).set('Cookie', cookieOf(first)).set(...XHR).expect(401);
    await api().post(v1('/auth/refresh')).set('Cookie', cookieOf(second)).set(...XHR).expect(401);
  });

  it('invalidates the access token immediately on logout', async () => {
    const session = await signIn(await createAccount({ role: 'hr' }));
    await session.get('/auth/me').expect(200);
    await session.agent.post(v1('/auth/logout')).set(...XHR).expect(200);
    const res = await session.get('/auth/me').expect(401);
    expect(res.body.code).toBe('SESSION_ENDED');
  });

  it('lists and revokes other sessions', async () => {
    const user = await createAccount({ role: 'hr' });
    const one = await signIn(user);
    const two = await signIn(user);
    const list = await one.get('/auth/sessions').expect(200);
    expect(list.body.data).toHaveLength(2);
    const other = list.body.data.find((s) => !s.current);
    await one.delete(`/auth/sessions/${other.id}`).expect(200);
    await two.get('/auth/me').expect(401);
    await one.get('/auth/me').expect(200);
  });

  it('rejects forged and unsigned tokens', async () => {
    const none = `${Buffer.from('{"alg":"none"}').toString('base64url')}.${Buffer.from('{"sub":"x","aud":"access"}').toString('base64url')}.`;
    for (const token of ['garbage', none]) await api().get(v1('/auth/me')).set('Authorization', `Bearer ${token}`).expect(401);
    await api().get(v1('/auth/me')).expect(401);
  });
});

describe('passwords', () => {
  it('forces a temporary password to be changed before admin access', async () => {
    const session = await signIn(await createAccount({ role: 'super-admin', mustChangePassword: true }));
    const blocked = await session.get('/users').expect(403);
    expect(blocked.body.code).toBe('PASSWORD_CHANGE_REQUIRED');
    await session.post('/auth/change-password').send({ currentPassword: PASSWORD, password: 'Another-Strong-7' }).expect(200);
    await session.get('/users').expect(200);
  });

  it('resets a password with a single-use link and ends all sessions', async () => {
    const user = await createAccount({ role: 'hr' });
    const session = await signIn(user);
    await api().post(v1('/auth/forgot-password')).send({ email: user.email }).expect(200);
    await expect.poll(() => EmailLog.countDocuments({ to: user.email, template: 'reset-password' })).toBe(1);
    const token = await tokenFromMail(user.email, 'reset-password');
    await api().post(v1('/auth/reset-password')).send({ token, password: 'Brand-New-Pass-1' }).expect(200);
    await api().post(v1('/auth/reset-password')).send({ token, password: 'Brand-New-Pass-2' }).expect(400);
    await session.get('/auth/me').expect(401);
    await login(user.email, 'Brand-New-Pass-1').expect(200);
  });

  it('does not reveal whether an address has an account', async () => {
    const res = await api().post(v1('/auth/forgot-password')).send({ email: 'ghost@example.org' }).expect(200);
    expect(res.body.message).toMatch(/If an account exists/);
    expect(await EmailLog.countDocuments({ to: 'ghost@example.org' })).toBe(0);
  });
});

describe('two-factor authentication', () => {
  it('enrols, challenges at sign-in, blocks code replay and accepts a recovery code once', async () => {
    const user = await createAccount({ role: 'super-admin' });
    const session = await signIn(user);
    const setup = await session.post('/auth/2fa/setup').send({ password: PASSWORD }).expect(200);
    expect(setup.body.data.qr).toMatch(/^data:image\/png/);
    const totp = new TOTP({ secret: Secret.fromBase32(setup.body.data.secret), digits: 6, period: 30 });
    await session.post('/auth/2fa/enable').send({ code: '000000' === totp.generate() ? '111111' : '000000' }).expect(400);
    const enabled = await session.post('/auth/2fa/enable').send({ code: totp.generate() }).expect(200);
    const { recoveryCodes } = enabled.body.data;
    expect(recoveryCodes).toHaveLength(8);

    const challenged = await login(user.email).expect(200);
    expect(challenged.body.data.twoFactorRequired).toBe(true);
    expect(challenged.headers['set-cookie']).toBeUndefined();
    const { challenge } = challenged.body.data;
    // A challenge is not an access token.
    await api().get(v1('/auth/me')).set('Authorization', `Bearer ${challenge}`).expect(401);

    const code = totp.generate();
    await api().post(v1('/auth/2fa/verify')).send({ challenge, code }).expect(200);
    await api().post(v1('/auth/2fa/verify')).send({ challenge, code }).expect(401);
    await api().post(v1('/auth/2fa/verify')).send({ challenge, code: recoveryCodes[0] }).expect(200);
    await api().post(v1('/auth/2fa/verify')).send({ challenge, code: recoveryCodes[0] }).expect(401);

    const stored = await User.findById(user._id).select('+twoFactorSecret +recoveryCodes').lean();
    expect(stored.twoFactorSecret).not.toContain(setup.body.data.secret);
    expect(stored.recoveryCodes).not.toContain(recoveryCodes[1]);
  });

  it('can be made mandatory for administrators', async () => {
    const owner = await createAccount({ role: 'super-admin' });
    const session = await signIn(owner);
    const security = { requireStaff2FA: true, maxFailedLogins: 5, lockMinutes: 15 };
    // The person switching it on must already use it, so nobody locks themselves out.
    await session.put('/settings/manage/security').send(security).expect(400);
    await User.updateOne({ _id: owner._id }, { twoFactorEnabled: true });
    await session.put('/settings/manage/security').send(security).expect(200);
    const other = await signIn(await createAccount({ role: 'hr' }));
    const res = await other.get('/inquiries/manage').expect(403);
    expect(res.body.code).toBe('TWO_FACTOR_REQUIRED');
    await session.put('/settings/manage/security').send({ ...security, requireStaff2FA: false }).expect(200);
  });
});
