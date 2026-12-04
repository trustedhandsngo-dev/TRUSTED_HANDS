/**
 * Creates the first Super Admin, or recovers access to one.
 *
 *   npm run create-admin -- --name="Asha Rao" --email=asha@example.org
 *   npm run create-admin -- --email=asha@example.org --recover
 *
 * The password is read from ADMIN_PASSWORD. Without it a random one-time password is generated,
 * printed once, and must be changed at first sign-in. No default password exists.
 */
import { randomBytes } from 'node:crypto';
import { Role, User, AuditLog } from '../src/models/index.js';
import { createSuperAdmin, ensureRoles, hashPassword, endSessions } from '../src/services/auth.js';
import { SUPER_ADMIN } from '../src/config/permissions.js';
import { email as emailRule, password as passwordRule } from '../src/validators/common.js';
import { env } from '../src/config/env.js';
import { args, runScript } from './lib.js';

const generate = () => `Aa7-${randomBytes(15).toString('base64url')}`;

await runScript(async () => {
  const { flags } = args();
  const address = emailRule.safeParse(flags.email || env.ADMIN_EMAIL);
  if (!address.success) throw new Error('Pass --email=you@example.org (or set ADMIN_EMAIL)');
  const supplied = process.env.ADMIN_PASSWORD;
  if (supplied) {
    const check = passwordRule.safeParse(supplied);
    if (!check.success) throw new Error(`ADMIN_PASSWORD: ${check.error.issues.map((i) => i.message).join(', ')}`);
  }
  const password = supplied || generate();

  await ensureRoles();
  const role = await Role.findOne({ key: SUPER_ADMIN });
  const existing = await User.findOne({ email: address.data });

  if (flags.recover) {
    if (!existing || String(existing.role) !== String(role._id)) throw new Error('No Super Admin uses that email address');
    await User.updateOne({ _id: existing._id }, {
      passwordHash: await hashPassword(password), mustChangePassword: true, status: 'active',
      failedLogins: 0, lockedUntil: null, twoFactorEnabled: false, $unset: { twoFactorSecret: 1, recoveryCodes: 1 },
    });
    await endSessions(existing._id);
    await AuditLog.create({ action: 'recover', resource: 'user', resourceId: String(existing._id), actorName: 'command line' });
    console.log('Super Admin recovered. Two-factor authentication was reset and all sessions ended.');
  } else {
    if (existing) throw new Error('That email already has an account. Use --recover to regain Super Admin access.');
    if ((await User.exists({ role: role._id })) && !flags.additional) {
      throw new Error('A Super Admin already exists. Create more accounts in the dashboard, or pass --additional.');
    }
    const name = String(flags.name || 'Super Admin').trim();
    await createSuperAdmin({ name, email: address.data, password, mustChangePassword: !supplied });
    console.log(`Super Admin created for ${address.data}.`);
  }
  if (!supplied) console.log(`\nOne-time password (shown only now): ${password}\nYou will be asked to change it at first sign-in.`);
});
