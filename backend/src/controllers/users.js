import { User, Role, Counter, AuditLog } from '../models/index.js';
import * as auth from '../services/auth.js';
import { audit } from '../services/audit.js';
import { sendEmail, siteUrl } from '../services/email.js';
import { inTransaction } from '../config/db.js';
import { env } from '../config/env.js';
import { badRequest, conflict, notFound } from '../utils/ApiError.js';
import { ok, created, paged } from '../utils/respond.js';
import { allOf, paginate, parsePaging, parseSort, searchFilter, pickFilters } from '../utils/query.js';
import { randomToken } from '../utils/crypto.js';
import { ALL_PERMISSIONS, PERMISSION_GROUPS, RESERVED_PERMISSIONS, SUPER_ADMIN } from '../config/permissions.js';
import { toSlug } from '../utils/slug.js';

export async function listUsers(req, res) {
  const filter = allOf({ userType: 'staff' }, searchFilter(req.query.search, ['name', 'email']), pickFilters(req.query, { status: 'string', role: 'id' }));
  return paged(res, await paginate(User, filter, parsePaging(req.query), { sort: parseSort(req.query.sort, ['name', 'createdAt', 'lastLoginAt']), populate: { path: 'role', select: 'name key' } }));
}

/** Staff names for assignment menus; exposes nothing beyond name and id. */
export async function listAssignees(_req, res) {
  return ok(res, await User.find({ userType: 'staff', status: 'active' }).select('name').sort('name'));
}

async function findStaff(id) {
  const user = await User.findOne({ _id: id, userType: 'staff' }).populate('role');
  if (!user) throw notFound('Administrator');
  return user;
}

export async function getUser(req, res) {
  const user = await findStaff(req.params.id);
  const activity = await AuditLog.find({ actor: user._id }).sort('-createdAt').limit(30).select('action resource resourceId createdAt ip');
  return ok(res, { user, activity });
}

async function confirmSensitive(req) {
  const actor = await User.findById(req.user._id).select('+passwordHash');
  if (!req.body.confirmPassword || !(await auth.checkPassword(req.body.confirmPassword, actor.passwordHash))) {
    throw badRequest('Enter your own password to confirm this Super Admin change', [{ field: 'confirmPassword', message: 'Required for Super Admin changes' }]);
  }
}

async function setupLink(user) {
  const token = await auth.createAuthToken(user._id, 'reset-password', 30);
  const url = siteUrl(`/reset-password?token=${token}`);
  const result = await sendEmail('account-created', user.email, { name: user.name, url });
  // Without a working email service the link is shown once to the Super Admin to pass on securely.
  return { delivery: result.status, ...(!env.emailLive || result.status === 'failed' ? { setupUrl: url } : {}) };
}

export async function createUser(req, res) {
  const { name, email, phone, role: roleId } = req.body;
  const role = await Role.findById(roleId);
  if (!role) throw badRequest('Choose a valid role');
  if (role.key === SUPER_ADMIN) await confirmSensitive(req);
  if (await User.exists({ email })) throw conflict('An account with this email already exists');
  const user = await User.create({ name, email, phone, role: role._id, userType: 'staff', passwordHash: await auth.hashPassword(randomToken(32)) });
  await audit(req, 'create', 'user', user._id, { after: { name, email, role: role.name } });
  return created(res, { user, ...(await setupLink(user)) }, 'Administrator created');
}

export async function updateUser(req, res) {
  const target = await findStaff(req.params.id);
  const { confirmPassword: _confirm, ...changes } = req.body;
  const nextRole = changes.role ? await Role.findById(changes.role) : target.role;
  if (!nextRole) throw badRequest('Choose a valid role');
  const isSuper = target.role.key === SUPER_ADMIN;
  const roleChanges = String(nextRole._id) !== String(target.role._id);
  const losesSuper = isSuper && (nextRole.key !== SUPER_ADMIN || changes.status === 'inactive');
  if (String(target._id) === String(req.user._id) && (roleChanges || changes.status === 'inactive')) throw badRequest('You cannot change your own role or deactivate yourself');
  if (isSuper || nextRole.key === SUPER_ADMIN) await confirmSensitive(req);
  const before = { name: target.name, role: target.role.name, status: target.status };

  await inTransaction(async (session) => {
    if (losesSuper) {
      // Writing the same guard document makes concurrent demotions conflict and re-check.
      await Counter.updateOne({ _id: 'super-admin-guard' }, { $inc: { seq: 1 } }, { upsert: true, session });
      const others = await User.countDocuments({ role: target.role._id, status: 'active', _id: { $ne: target._id } }).session(session);
      if (!others) throw conflict('This is the last active Super Admin. Create another before changing this account.');
    }
    await User.updateOne({ _id: target._id }, changes, { session, runValidators: true });
  });
  if (roleChanges || changes.status === 'inactive') await auth.endSessions(target._id);
  const updated = await findStaff(target._id);
  await audit(req, 'update', 'user', target._id, { before, after: { name: updated.name, role: updated.role.name, status: updated.status } });
  return ok(res, updated, 'Account updated');
}

export async function resetUser(req, res) {
  const target = await findStaff(req.params.id);
  if (String(target._id) === String(req.user._id)) throw badRequest('Use your account page for your own password and 2FA');
  if (target.role.key === SUPER_ADMIN || req.body.resetTwoFactor) await confirmSensitive(req);
  const update = { passwordHash: await auth.hashPassword(randomToken(32)), failedLogins: 0, $unset: { lockedUntil: 1 } };
  if (req.body.resetTwoFactor) {
    update.twoFactorEnabled = false;
    Object.assign(update.$unset, { twoFactorSecret: 1, recoveryCodes: 1, twoFactorLastStep: 1 });
  }
  await User.updateOne({ _id: target._id }, update);
  await auth.endSessions(target._id);
  await audit(req, 'account-reset', 'user', target._id, { metadata: { twoFactorCleared: Boolean(req.body.resetTwoFactor) } });
  return ok(res, await setupLink(target), 'Account reset and signed out');
}

export async function listRoles(_req, res) {
  await auth.ensureRoles();
  const [roles, counts] = await Promise.all([
    Role.find().sort('createdAt'),
    User.aggregate([{ $match: { userType: 'staff' } }, { $group: { _id: '$role', n: { $sum: 1 } } }]),
  ]);
  const byRole = new Map(counts.map((c) => [String(c._id), c.n]));
  return ok(res, { roles: roles.map((r) => ({ ...r.toJSON(), users: byRole.get(String(r._id)) ?? 0 })), catalogue: PERMISSION_GROUPS, reserved: RESERVED_PERMISSIONS });
}

function cleanPermissions(list) {
  const unknown = list.filter((p) => !ALL_PERMISSIONS.includes(p));
  if (unknown.length) throw badRequest(`Unknown permission: ${unknown[0]}`);
  const reserved = list.filter((p) => RESERVED_PERMISSIONS.includes(p));
  if (reserved.length) throw badRequest(`"${reserved[0]}" is reserved for the Super Admin role`);
  return [...new Set(list)];
}

export async function createRole(req, res) {
  const role = await Role.create({ key: toSlug(req.body.name), name: req.body.name, description: req.body.description, permissions: cleanPermissions(req.body.permissions) });
  await audit(req, 'create', 'role', role._id, { after: role });
  return created(res, role, 'Role created');
}

export async function updateRole(req, res) {
  const role = await Role.findById(req.params.id);
  if (!role) throw notFound('Role');
  if (role.key === SUPER_ADMIN) throw badRequest('The Super Admin role cannot be changed');
  const before = { name: role.name, permissions: [...role.permissions] };
  if (req.body.permissions) role.permissions = cleanPermissions(req.body.permissions);
  if (req.body.name && !role.isSystem) role.name = req.body.name;
  if (req.body.description !== undefined) role.description = req.body.description;
  await role.save();
  await audit(req, 'permissions-changed', 'role', role._id, { before, after: { name: role.name, permissions: role.permissions } });
  return ok(res, role, 'Role updated');
}

export async function deleteRole(req, res) {
  const role = await Role.findById(req.params.id);
  if (!role) throw notFound('Role');
  if (role.isSystem) throw badRequest('Built-in roles cannot be deleted');
  if (await User.exists({ role: role._id })) throw conflict('Reassign the accounts using this role first');
  await role.deleteOne();
  await audit(req, 'delete', 'role', role._id, { before: role });
  return ok(res, {}, 'Role deleted');
}
