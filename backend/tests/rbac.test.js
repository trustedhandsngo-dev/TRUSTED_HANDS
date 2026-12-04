import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AuditLog, Role, User } from '../src/models/index.js';
import { PASSWORD, api, createAccount, signIn, staffSession, startDatabase, stopDatabase, unique, v1 } from './helpers.js';

let sessions;
beforeAll(async () => {
  await startDatabase();
  sessions = {
    super: await staffSession('super-admin'),
    projects: await staffSession('project-manager'),
    volunteers: await staffSession('volunteer-coordinator'),
    hr: await staffSession('hr'),
    volunteer: await signIn(await createAccount()),
  };
});
afterAll(stopDatabase);

/** Every management area and the roles allowed to read it. Anything not listed must be refused. */
const MATRIX = [
  ['/users', ['super']],
  ['/roles', ['super']],
  ['/backups', ['super']],
  ['/audit-logs', ['super']],
  ['/settings/manage/security', ['super']],
  ['/settings/manage/seo', ['super']],
  ['/settings/manage/navigation', ['super']],
  ['/organization/manage', ['super']],
  ['/home/manage', ['super']],
  ['/pages/manage', ['super']],
  ['/subscribers/manage', ['super']],
  ['/donations/manage', ['super']],
  ['/receipts/manage', ['super']],
  ['/campaigns/manage', ['super', 'projects', 'volunteers']],
  ['/categories/manage', ['super', 'projects', 'volunteers']],
  ['/packages/manage', ['super', 'projects', 'volunteers']],
  ['/events/manage', ['super', 'projects', 'volunteers']],
  ['/event-registrations/manage', ['super', 'projects', 'volunteers']],
  ['/news/manage', ['super', 'projects']],
  ['/gallery/manage', ['super', 'projects']],
  ['/library/manage', ['super', 'projects']],
  ['/volunteers/manage', ['super', 'volunteers', 'hr']],
  ['/volunteer-applications/manage', ['super', 'volunteers', 'hr']],
  ['/volunteer-tasks/manage', ['super', 'volunteers']],
  ['/attendance/manage', ['super', 'volunteers']],
  ['/team/manage', ['super', 'hr']],
  ['/staff-records/manage', ['super', 'hr']],
  ['/admin-records/manage', ['super', 'hr']],
  ['/inquiries/manage', ['super', 'hr']],
  ['/media', ['super', 'projects', 'volunteers', 'hr']],
  ['/admin/overview', ['super', 'projects', 'volunteers', 'hr']],
  ['/admin/notifications', ['super', 'projects', 'volunteers', 'hr']],
  ['/reports/types', ['super', 'projects', 'volunteers', 'hr']],
];

describe('role access matrix', () => {
  it.each(MATRIX)('%s', async (path, allowed) => {
    for (const [name, session] of Object.entries(sessions)) {
      const res = await session.get(path);
      expect(res.status, `${name} on ${path}: ${res.body.message}`).toBe(allowed.includes(name) ? 200 : 403);
    }
    await api().get(v1(path)).expect(401);
  });
});

describe('organisation and finance settings', () => {
  it('keeps bank and receipt configuration away from everyone but the Super Admin', async () => {
    await sessions.super.patch('/organization/manage').send({ donation: { upiId: 'ngo@testbank' } }).expect(200);
    for (const name of ['projects', 'volunteers', 'hr', 'volunteer']) {
      await sessions[name].patch('/organization/manage').send({ donation: { upiId: 'thief@testbank' } }).expect(403);
    }
    const editorRole = await sessions.super.post('/roles').send({ name: 'Editor', permissions: ['organization.manage'] }).expect(201);
    const editor = await signIn(await createAccount({ role: editorRole.body.data.key }));
    const view = await editor.get('/organization/manage').expect(200);
    expect(view.body.data).not.toHaveProperty('donation');
    expect(view.body.data).not.toHaveProperty('receipt');
    await editor.patch('/organization/manage').send({ tagline: 'Updated by an editor' }).expect(200);
    await editor.patch('/organization/manage').send({ tagline: 'x', donation: { upiId: 'thief@testbank' } }).expect(403);
    const publicView = await api().get(v1('/organization')).expect(200);
    expect(publicView.body.data).not.toHaveProperty('donation');
  });
});

describe('administrator accounts', () => {
  const roleId = async (key) => String((await Role.findOne({ key }))._id);

  it('creates an account and returns a setup link only while email is not configured', async () => {
    const email = `new-${unique()}@example.org`;
    const res = await sessions.super.post('/users').send({ name: 'New Person', email, role: await roleId('hr') }).expect(201);
    expect(res.body.data.delivery).toBe('logged');
    expect(res.body.data.setupUrl).toMatch(/reset-password\?token=/);
    await sessions.super.post('/users').send({ name: 'Again', email, role: await roleId('hr') }).expect(409);
  });

  it('asks for the actor password before granting Super Admin', async () => {
    const body = { name: 'Second Owner', email: `owner-${unique()}@example.org`, role: await roleId('super-admin') };
    await sessions.super.post('/users').send(body).expect(400);
    await sessions.super.post('/users').send({ ...body, confirmPassword: 'wrong' }).expect(400);
    await sessions.super.post('/users').send({ ...body, confirmPassword: PASSWORD }).expect(201);
    await User.deleteOne({ email: body.email });
  });

  it('prevents self-demotion and removal of the last Super Admin', async () => {
    const id = String(sessions.super.user._id);
    await sessions.super.patch(`/users/${id}`).send({ status: 'inactive', confirmPassword: PASSWORD }).expect(400);
    await sessions.super.patch(`/users/${id}`).send({ role: await roleId('hr'), confirmPassword: PASSWORD }).expect(400);
    expect((await User.findById(id)).status).toBe('active');
  });

  it('never leaves zero Super Admins when two demote each other at once', async () => {
    const second = await signIn(await createAccount({ role: 'super-admin' }));
    const hr = await roleId('hr');
    const results = await Promise.all([
      sessions.super.patch(`/users/${second.user._id}`).send({ role: hr, confirmPassword: PASSWORD }),
      second.patch(`/users/${sessions.super.user._id}`).send({ role: hr, confirmPassword: PASSWORD }),
    ]);
    const superRole = await roleId('super-admin');
    expect(await User.countDocuments({ role: superRole, status: 'active' })).toBeGreaterThanOrEqual(1);
    expect(results.filter((r) => r.status === 200).length).toBeLessThanOrEqual(1);
    // Restore the shared session for later tests.
    await User.updateOne({ _id: sessions.super.user._id }, { role: superRole });
    sessions.super = await signIn(await User.findById(sessions.super.user._id).populate('role'), { portal: 'admin' });
  });

  it('ends sessions at once when an account is deactivated', async () => {
    const target = await signIn(await createAccount({ role: 'hr' }));
    await sessions.super.patch(`/users/${target.user._id}`).send({ status: 'inactive' }).expect(200);
    await target.get('/auth/me').expect(401);
    expect(await AuditLog.exists({ action: 'update', resource: 'user', resourceId: String(target.user._id) })).toBeTruthy();
  });

  it('keeps reserved permissions out of custom roles and protects built-in roles', async () => {
    for (const reserved of ['users.manage', 'finance.settings', 'donations.reverse', 'backups.manage']) {
      await sessions.super.post('/roles').send({ name: `Bad ${reserved}`, permissions: [reserved] }).expect(400);
    }
    await sessions.super.post('/roles').send({ name: 'Unknown', permissions: ['everything'] }).expect(400);
    await sessions.super.patch(`/roles/${await roleId('super-admin')}`).send({ permissions: [] }).expect(400);
    await sessions.super.delete(`/roles/${await roleId('hr')}`).expect(400);
  });

  it('applies permission changes to signed-in users immediately', async () => {
    const role = await sessions.super.post('/roles').send({ name: `Temp ${unique()}`, permissions: ['inquiries.view'] }).expect(201);
    const member = await signIn(await createAccount({ role: role.body.data.key }));
    await member.get('/inquiries/manage').expect(200);
    await sessions.super.patch(`/roles/${role.body.data._id}`).send({ permissions: [] }).expect(200);
    await member.get('/inquiries/manage').expect(403);
  });

  it('redacts secrets in audit logs', async () => {
    const logs = await AuditLog.find().lean();
    const text = JSON.stringify(logs);
    expect(text).not.toContain(PASSWORD);
    expect(text).not.toMatch(/passwordHash":"\$2/);
  });
});
